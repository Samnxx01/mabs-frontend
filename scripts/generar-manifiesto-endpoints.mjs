#!/usr/bin/env node
/**
 * Manifiesto estático de endpoints por página.
 *
 * Recorre el código (con el compilador de TypeScript, sin ejecutarlo) y, por cada página registrada en
 * `presentation/pages`, calcula los endpoints de la API propia que consumen la página, los subcomponentes que de
 * verdad renderiza (incluidos los MODALES aún no abiertos), sus hooks y SOLO los métodos de servicio que llama.
 * El análisis sigue cada símbolo importado hasta su export real (grafo de uso), no archivos completos: un archivo
 * importado solo por una constante, o un provider, no arrastra los endpoints que contiene. Vincular es autorizar, así
 * que prefiere quedarse corto antes que ampliar de más (lo que falte lo cubre la grabadora en tiempo de ejecución).
 *
 * Salida: src/app/generated/endpointsPorVista.json  →  { componentes: { NombreDePagina: [{ method, path }] } }
 * La clave es el nombre del archivo de la página, igual que `ruta.component` y el registro de componentes.
 *
 * Es AUTOMÁTICO: lo ejecuta el plugin de Vite (`vite-plugin-manifiesto-endpoints.mjs`) al arrancar el servidor de
 * desarrollo, al compilar y cada vez que cambia un archivo de `src`. También sirve por consola:
 *   node scripts/generar-manifiesto-endpoints.mjs
 *   DEBUG_PAGINA=NombreDePagina node scripts/generar-manifiesto-endpoints.mjs   (muestra de qué archivo viene cada endpoint)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const PAGES = path.join(SRC, 'app', 'presentation', 'pages');
export const SALIDA = path.join(SRC, 'app', 'generated', 'endpointsPorVista.json');
const EXTENSIONES = ['.tsx', '.ts', '.jsx', '.js'];
const MAX_PROFUNDIDAD_LOCAL = 6;
const PREFIJOS_EXCLUIDOS = ['/api/seguridad/vinculaciones-automaticas'];
const ENVOLTURAS_DE_COMPONENTE = new Set(['memo', 'forwardRef', 'observer']);
const METODOS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const REGISTRO_COMPLETO = '[registro]';
const METODO_DE_AXIOS = { get: 'GET', post: 'POST', put: 'PUT', patch: 'PATCH', delete: 'DELETE' };

// ── Utilidades de archivos ─────────────────────────────────────────────────────────────────────────────────

const listarArchivos = (dir, acumulado = []) => {
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, entrada.name);
    if (entrada.isDirectory()) listarArchivos(ruta, acumulado);
    else if (EXTENSIONES.includes(path.extname(entrada.name)) && !entrada.name.endsWith('.d.ts')) acumulado.push(ruta);
  }
  return acumulado;
};

const esArchivo = (ruta) => {
  try {
    return fs.statSync(ruta).isFile();
  } catch {
    return false;
  }
};

const resolverImport = (desde, especificador) => {
  let base;
  if (especificador.startsWith('@/')) base = path.join(SRC, especificador.slice(2));
  else if (especificador.startsWith('.')) base = path.resolve(path.dirname(desde), especificador);
  else return null;
  const candidatos = [base, ...EXTENSIONES.map((e) => base + e), ...EXTENSIONES.map((e) => path.join(base, `index${e}`))];
  return candidatos.find((c) => EXTENSIONES.includes(path.extname(c)) && esArchivo(c)) || null;
};

// ── Utilidades de AST ──────────────────────────────────────────────────────────────────────────────────────────

const desenvolver = (nodo) => {
  let actual = nodo;
  while (actual && (ts.isParenthesizedExpression(actual) || ts.isAsExpression(actual) || ts.isNonNullExpression(actual)
    || ts.isTypeAssertionExpression?.(actual) || ts.isSatisfiesExpression?.(actual))) {
    actual = actual.expression;
  }
  return actual;
};

const nombreDePropiedad = (nombre) => {
  if (!nombre) return null;
  if (ts.isIdentifier(nombre) || ts.isStringLiteral(nombre) || ts.isNumericLiteral(nombre)) return nombre.text;
  return null;
};

const esFuncion = (nodo) => Boolean(nodo) && (ts.isArrowFunction(nodo) || ts.isFunctionExpression(nodo)
  || ts.isFunctionDeclaration(nodo) || ts.isMethodDeclaration(nodo));

/** `memo(X)`, `React.memo(X)`, `forwardRef(...)`: el componente real es el primer argumento. */
const desenvolverEnvoltura = (nodo) => {
  let actual = desenvolver(nodo);
  while (actual && ts.isCallExpression(actual)) {
    const callee = actual.expression;
    const nombre = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
    if (!ENVOLTURAS_DE_COMPONENTE.has(nombre) || !actual.arguments[0]) break;
    actual = desenvolver(actual.arguments[0]);
  }
  return actual;
};

/** Archivo de `import('x')` dentro de `lazy(() => import('x'))` (o `React.lazy`). */
const archivoDeLazy = (inicializador, archivo) => {
  const nodo = desenvolver(inicializador);
  if (!nodo || !ts.isCallExpression(nodo)) return null;
  const callee = nodo.expression;
  const nombre = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
  if (nombre !== 'lazy' || !nodo.arguments[0]) return null;
  let destino = null;
  const buscar = (n) => {
    if (destino) return;
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
      destino = resolverImport(archivo, n.arguments[0].text);
    }
    ts.forEachChild(n, buscar);
  };
  buscar(nodo.arguments[0]);
  return destino;
};

/** Genera el manifiesto y lo escribe (solo si cambió). Devuelve un resumen. */
export function generarManifiesto({ silencioso = false, depurarPagina = process.env.DEBUG_PAGINA } = {}) {
  // ── Análisis de un archivo ───────────────────────────────────────────────────────────────────────────────────
  const cacheArchivos = new Map();

  const analizarArchivo = (archivo) => {
    if (cacheArchivos.has(archivo)) return cacheArchivos.get(archivo);
    const texto = fs.readFileSync(archivo, 'utf8');
    const kind = archivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const sf = ts.createSourceFile(archivo, texto, ts.ScriptTarget.Latest, true, kind);

    const info = {
      archivo,
      sf,
      constantes: new Map(), // nombre → nodo inicializador (const) o función declarada
      exportaciones: new Map(), // nombre → { tipo: 'fn', nodo } | { tipo: 'obj', miembros } | { tipo: 'reexport', archivo, importado }
      imports: new Map(), // nombre local → { archivo, tipo: 'default'|'named'|'namespace', importado }
    };
    cacheArchivos.set(archivo, info);

    const registrarObjeto = (literal) => {
      const miembros = new Map();
      for (const prop of literal.properties) {
        const clave = nombreDePropiedad(prop.name);
        if (!clave) continue;
        if (ts.isMethodDeclaration(prop)) miembros.set(clave, prop);
        else if (ts.isPropertyAssignment(prop)) miembros.set(clave, prop.initializer);
      }
      return { tipo: 'obj', miembros };
    };

    const registrarExport = (nombreExportado, valor) => {
      if (!nombreExportado) return;
      const nodo = desenvolverEnvoltura(valor);
      if (!nodo) return;
      if (ts.isIdentifier(nodo)) {
        // `export default Componente;` → el inicializador local de ese nombre.
        const local = info.constantes.get(nodo.text);
        if (local && local !== valor) registrarExport(nombreExportado, local);
        return;
      }
      if (ts.isObjectLiteralExpression(nodo)) info.exportaciones.set(nombreExportado, registrarObjeto(nodo));
      else if (esFuncion(nodo)) info.exportaciones.set(nombreExportado, { tipo: 'fn', nodo });
    };

    // Pasada 1: imports, constantes y funciones de primer nivel.
    for (const sentencia of sf.statements) {
      if (ts.isImportDeclaration(sentencia) && ts.isStringLiteral(sentencia.moduleSpecifier)) {
        const destino = resolverImport(archivo, sentencia.moduleSpecifier.text);
        const clausula = sentencia.importClause;
        if (!destino || !clausula) continue;
        if (clausula.name) info.imports.set(clausula.name.text, { archivo: destino, tipo: 'default', importado: 'default' });
        const enlaces = clausula.namedBindings;
        if (enlaces && ts.isNamedImports(enlaces)) {
          for (const el of enlaces.elements) {
            info.imports.set(el.name.text, { archivo: destino, tipo: 'named', importado: (el.propertyName || el.name).text });
          }
        } else if (enlaces && ts.isNamespaceImport(enlaces)) {
          info.imports.set(enlaces.name.text, { archivo: destino, tipo: 'namespace', importado: '*' });
        }
      } else if (ts.isVariableStatement(sentencia)) {
        for (const decl of sentencia.declarationList.declarations) {
          if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;
          info.constantes.set(decl.name.text, decl.initializer);
          // `const Modal = lazy(() => import('./Modal'))` se comporta como un import por defecto.
          const destinoLazy = archivoDeLazy(decl.initializer, archivo);
          if (destinoLazy) info.imports.set(decl.name.text, { archivo: destinoLazy, tipo: 'default', importado: 'default' });
        }
      } else if (ts.isFunctionDeclaration(sentencia) && sentencia.name) {
        info.constantes.set(sentencia.name.text, sentencia);
      }
    }

    // Pasada 2: exportaciones.
    for (const sentencia of sf.statements) {
      const exportado = sentencia.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      const esDefault = sentencia.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
      if (ts.isFunctionDeclaration(sentencia) && exportado) {
        registrarExport(esDefault ? 'default' : sentencia.name?.text, sentencia);
      } else if (ts.isVariableStatement(sentencia) && exportado) {
        for (const decl of sentencia.declarationList.declarations) {
          if (ts.isIdentifier(decl.name) && decl.initializer) registrarExport(decl.name.text, decl.initializer);
        }
      } else if (ts.isExportAssignment(sentencia)) {
        registrarExport('default', sentencia.expression);
      } else if (ts.isExportDeclaration(sentencia) && sentencia.exportClause && ts.isNamedExports(sentencia.exportClause)) {
        const destino = sentencia.moduleSpecifier && ts.isStringLiteral(sentencia.moduleSpecifier)
          ? resolverImport(archivo, sentencia.moduleSpecifier.text) : null;
        for (const el of sentencia.exportClause.elements) {
          const origen = (el.propertyName || el.name).text;
          if (destino) info.exportaciones.set(el.name.text, { tipo: 'reexport', archivo: destino, importado: origen });
          else if (info.constantes.has(origen)) registrarExport(el.name.text, info.constantes.get(origen));
        }
      }
    }
    return info;
  };

  // ── Resolución de URLs y métodos ──────────────────────────────────────────────────────────────────────────────

  /** Valores posibles (cadenas) de una expresión de URL, `{ truncado, valor }` si termina en sufijo dinámico, o null. */
  const resolverTexto = (expr, info, profundidad = 0) => {
    const nodo = desenvolver(expr);
    if (!nodo || profundidad > 6) return null;

    if (ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo)) return [nodo.text];

    if (ts.isTemplateExpression(nodo)) {
      let alternativas = [nodo.head.text];
      for (const span of nodo.templateSpans) {
        const valores = resolverTexto(span.expression, info, profundidad + 1);
        const esLiteral = Array.isArray(valores);
        const siguiente = [];
        for (const acumulado of alternativas) {
          if (esLiteral) {
            for (const v of valores) siguiente.push(acumulado + v + span.literal.text);
          } else if (!acumulado.endsWith('/') && acumulado.includes('/api/')) {
            // `/api/x${query}`: sufijo dinámico pegado a un segmento (query/fragmento): se descarta lo que sigue.
            return { truncado: true, valor: acumulado };
          } else {
            siguiente.push(`${acumulado}:id${span.literal.text}`);
          }
        }
        alternativas = siguiente;
      }
      return alternativas;
    }

    if (ts.isBinaryExpression(nodo)) {
      if (nodo.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        const izq = resolverTexto(nodo.left, info, profundidad + 1);
        const der = resolverTexto(nodo.right, info, profundidad + 1);
        const izquierda = Array.isArray(izq) ? izq : [':id'];
        const derecha = Array.isArray(der) ? der : [':id'];
        return izquierda.flatMap((a) => derecha.map((b) => a + b));
      }
      if (nodo.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || nodo.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
        // `import.meta.env.X ?? '/api'`: se toma el valor literal de respaldo.
        return resolverTexto(nodo.right, info, profundidad + 1);
      }
      return null;
    }

    if (ts.isConditionalExpression(nodo)) {
      const a = resolverTexto(nodo.whenTrue, info, profundidad + 1);
      const b = resolverTexto(nodo.whenFalse, info, profundidad + 1);
      const todas = [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])];
      return todas.length ? todas : null;
    }

    if (ts.isIdentifier(nodo)) {
      // Una URL también puede depender de const declaradas dentro del hook/callback.
      // Se respeta el alcance léxico; no se toman valores de funciones hermanas.
      let inicializador;
      for (let scope = nodo.parent; scope; scope = scope.parent) {
        if (ts.isBlock(scope) || ts.isSourceFile(scope)) {
          const declaracion = scope.statements.flatMap((statement) => ts.isVariableStatement(statement)
            ? [...statement.declarationList.declarations] : []).find((decl) => ts.isIdentifier(decl.name) && decl.name.text === nodo.text);
          if (declaracion) { inicializador = declaracion.initializer; break; }
        }
        if (esFuncion(scope) && scope.parameters.some((param) => ts.isIdentifier(param.name) && param.name.text === nodo.text)) return null;
      }
      inicializador ??= info.constantes.get(nodo.text);
      if (inicializador && !ts.isFunctionDeclaration(inicializador)) return resolverTexto(inicializador, info, profundidad + 1);
      return null;
    }

    if (ts.isCallExpression(nodo) && ts.isIdentifier(nodo.expression)) {
      // UPDATE_URL(id) → cuerpo de la función con sus parámetros como `:id`.
      const fn = info.constantes.get(nodo.expression.text);
      const nodoFn = fn && desenvolver(fn);
      if (esFuncion(nodoFn)) {
        if (ts.isBlock(nodoFn.body)) {
          const retorno = nodoFn.body.statements.find((s) => ts.isReturnStatement(s) && s.expression);
          return retorno ? resolverTexto(retorno.expression, info, profundidad + 1) : null;
        }
        return resolverTexto(nodoFn.body, info, profundidad + 1);
      }
    }
    return null;
  };

  const limpiarPath = (valor) => {
    const texto = typeof valor === 'string' ? valor : valor?.valor;
    if (!texto) return null;
    const sinQuery = texto.split(/[?#]/, 1)[0].replace(/\/+$/, '').replace(/\/{2,}/g, '/');
    return sinQuery.startsWith('/api/') ? sinQuery : null;
  };

  /** Métodos HTTP de un objeto de opciones ({ method: 'PUT', … }); null si no son literales. */
  const resolverMetodos = (opciones, info) => {
    if (!opciones) return ['GET'];
    const nodo = desenvolver(opciones);
    if (!ts.isObjectLiteralExpression(nodo)) return null;
    const propiedad = nodo.properties.find((p) => ts.isPropertyAssignment(p) && nombreDePropiedad(p.name) === 'method');
    if (!propiedad) return nodo.properties.some((p) => ts.isSpreadAssignment(p)) ? null : ['GET'];
    const valores = resolverTexto(propiedad.initializer, info);
    const metodos = (Array.isArray(valores) ? valores : []).map((v) => String(v).toUpperCase()).filter((m) => METODOS.has(m));
    return metodos.length ? metodos : null;
  };

  // Llamadas a la API propia con URL o método dinámicos (únicas por posición en el código).
  const sinResolverNodos = new Set();
  const nuevoResultado = () => ({ endpoints: new Map() });
  const fusionar = (destino, origen) => {
    for (const [clave, valor] of origen.endpoints) if (!destino.endpoints.has(clave)) destino.endpoints.set(clave, valor);
  };

  const analizarLlamada = (llamada, info, resultado) => {
    const callee = llamada.expression;
    let urlExpr = null;
    let metodos = null;

    if (ts.isIdentifier(callee) && ['apiFetch', 'apiFetchPublic', 'fetch'].includes(callee.text)) {
      urlExpr = llamada.arguments[0];
      metodos = resolverMetodos(llamada.arguments[1], info);
    } else if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)
      && ['axiosClient', 'axios'].includes(callee.expression.text) && METODO_DE_AXIOS[callee.name.text]) {
      urlExpr = llamada.arguments[0];
      metodos = [METODO_DE_AXIOS[callee.name.text]];
    } else if (ts.isIdentifier(callee)) {
      // Transporte local simple: fetchSeguridadRutas(url) => apiFetch(endpoint, { method: 'GET', ... }).
      // Solo se infiere cuando no hay opciones del llamador que puedan cambiar el método.
      const wrapper = desenvolver(info.constantes.get(callee.text));
      const bloque = esFuncion(wrapper) ? desenvolver(wrapper.body) : null;
      const body = bloque && ts.isBlock(bloque)
        ? desenvolver(bloque.statements.find((statement) => ts.isReturnStatement(statement))?.expression)
        : bloque;
      const parametro = wrapper?.parameters?.[0]?.name;
      if (!body || !ts.isCallExpression(body) || !ts.isIdentifier(body.expression)
        || !['apiFetch', 'apiFetchPublic', 'fetch'].includes(body.expression.text)
        || !parametro || !ts.isIdentifier(parametro) || !body.arguments[0]
        || !ts.isIdentifier(body.arguments[0]) || body.arguments[0].text !== parametro.text) return;
      urlExpr = llamada.arguments[0];
      if (!llamada.arguments[1]) metodos = resolverMetodos(body.arguments[1], info);
      else {
        // cartFetch(endpoint, options) conserva method mediante ...options.
        const opciones = desenvolver(body.arguments[1]);
        const parametroOpciones = wrapper.parameters[1]?.name;
        if (!opciones || !ts.isObjectLiteralExpression(opciones) || !parametroOpciones || !ts.isIdentifier(parametroOpciones)) return;
        const spreads = opciones.properties.filter(ts.isSpreadAssignment);
        if (spreads.length !== 1 || !ts.isIdentifier(spreads[0].expression) || spreads[0].expression.text !== parametroOpciones.text
          || opciones.properties.some((property) => nombreDePropiedad(property.name) === 'method')) return;
        metodos = resolverMetodos(llamada.arguments[1], info);
      }
    } else return;

    if (!urlExpr) return;
    const valores = resolverTexto(urlExpr, info);
    const paths = (Array.isArray(valores) ? valores : valores ? [valores] : []).map(limpiarPath).filter(Boolean);
    if (!paths.length) {
      // Solo cuenta como "sin resolver" lo que parece una llamada a la API propia.
      const crudo = desenvolver(urlExpr);
      if (!ts.isStringLiteral(crudo) || String(crudo.text).startsWith('/api/')) sinResolverNodos.add(`${info.archivo}:${llamada.pos}`);
      return;
    }
    if (!metodos) {
      sinResolverNodos.add(`${info.archivo}:${llamada.pos}`);
      return;
    }
    for (const p of paths) {
      if (PREFIJOS_EXCLUIDOS.some((x) => p === x || p.startsWith(`${x}/`))) continue;
      for (const m of metodos) {
        resultado.endpoints.set(`${m} ${p}`, { method: m, path: p, fuente: path.relative(SRC, info.archivo) });
      }
    }
  };

  // ── Grafo de uso: endpoints de un nodo y de los símbolos importados que usa ──────────────────────────────────

  const cacheExports = new Map();
  const enProceso = new Set();

  /** Endpoints de un export (función/componente/hook, o miembro de un objeto de servicio) de un archivo. */
  const endpointsDeExport = (archivo, nombre, miembro = null) => {
    const clave = `${archivo}|${nombre}|${miembro || ''}`;
    if (cacheExports.has(clave)) return cacheExports.get(clave);
    if (enProceso.has(clave)) return nuevoResultado(); // ciclo de imports
    enProceso.add(clave);

    const info = analizarArchivo(archivo);
    const exp = info.exportaciones.get(nombre);
    const resultado = nuevoResultado();
    if (exp?.tipo === 'reexport') fusionar(resultado, endpointsDeExport(exp.archivo, exp.importado, miembro));
    else if (exp?.tipo === 'fn') recorrerNodo(info, exp.nodo, resultado, new Set(), 0);
    else if (exp?.tipo === 'obj' && miembro && exp.miembros.has(miembro)) recorrerNodo(info, exp.miembros.get(miembro), resultado, new Set(), 0);
    else if (exp?.tipo === 'obj' && miembro === REGISTRO_COMPLETO) {
      // Registro de componentes consultado con una clave dinámica: cualquiera de sus componentes puede renderizarse.
      for (const valor of exp.miembros.values()) {
        const nodo = desenvolver(valor);
        if (nodo && ts.isIdentifier(nodo) && /^[A-Z]/.test(nodo.text)) recorrerNodo(info, nodo, resultado, new Set(), 0);
      }
    }

    enProceso.delete(clave);
    cacheExports.set(clave, resultado);
    return resultado;
  };

  const usarImport = (info, nombreLocal, miembro, resultado) => {
    const enlace = info.imports.get(nombreLocal);
    if (!enlace) return;
    if (enlace.tipo === 'namespace') {
      if (miembro) fusionar(resultado, endpointsDeExport(enlace.archivo, miembro));
    } else {
      fusionar(resultado, endpointsDeExport(enlace.archivo, enlace.importado, miembro));
    }
  };

  const recorrerNodo = (info, nodo, resultado, visitados, profundidad) => {
    if (!nodo || visitados.has(nodo) || profundidad > MAX_PROFUNDIDAD_LOCAL) return;
    visitados.add(nodo);

    const referenciaLocal = (nombre) => {
      const local = info.constantes.get(nombre);
      const nodoLocal = local && desenvolverEnvoltura(local);
      if (esFuncion(nodoLocal)) recorrerNodo(info, nodoLocal, resultado, visitados, profundidad + 1);
    };

    const visitar = (actual) => {
      if (ts.isCallExpression(actual)) {
        analizarLlamada(actual, info, resultado);
        // `this.otro()` / `miServicio.otro()` dentro del mismo objeto de servicio.
        const callee = actual.expression;
        if (ts.isPropertyAccessExpression(callee)) {
          const miembro = callee.name.text;
          if (callee.expression.kind === ts.SyntaxKind.ThisKeyword) {
            for (const exp of info.exportaciones.values()) {
              if (exp.tipo === 'obj' && exp.miembros.has(miembro)) recorrerNodo(info, exp.miembros.get(miembro), resultado, visitados, profundidad + 1);
            }
          } else if (ts.isIdentifier(callee.expression)) {
            const objeto = info.constantes.get(callee.expression.text);
            const literal = objeto && desenvolver(objeto);
            if (literal && ts.isObjectLiteralExpression(literal)) {
              const prop = literal.properties.find((p) => nombreDePropiedad(p.name) === miembro);
              const valor = prop && (ts.isMethodDeclaration(prop) ? prop : ts.isPropertyAssignment(prop) ? prop.initializer : null);
              if (valor) recorrerNodo(info, valor, resultado, visitados, profundidad + 1);
            }
          }
        }
      } else if (ts.isElementAccessExpression(actual) && ts.isIdentifier(actual.expression) && info.imports.has(actual.expression.text)
        && !ts.isStringLiteral(actual.argumentExpression)) {
        // `REGISTRO[clave]` sobre un objeto importado de componentes.
        usarImport(info, actual.expression.text, REGISTRO_COMPLETO, resultado);
        visitar(actual.argumentExpression);
        return;
      } else if (ts.isPropertyAccessExpression(actual) && ts.isIdentifier(actual.expression) && info.imports.has(actual.expression.text)) {
        // `servicio.metodo` / `ns.funcion`: solo ese miembro del símbolo importado.
        usarImport(info, actual.expression.text, actual.name.text, resultado);
        return; // no se visita `servicio` suelto (usarlo sin miembro no atribuye nada)
      } else if (ts.isIdentifier(actual)) {
        // Función/componente local de primer nivel o símbolo importado (llamada, etiqueta JSX, valor, hook).
        referenciaLocal(actual.text);
        if (info.imports.has(actual.text)) usarImport(info, actual.text, null, resultado);
      }
      ts.forEachChild(actual, visitar);
    };
    visitar(nodo);
  };

  /** Fallback si la página no exporta un componente resoluble: todas las llamadas del archivo. */
  const endpointsDeArchivoCompleto = (archivo) => {
    const info = analizarArchivo(archivo);
    const resultado = nuevoResultado();
    recorrerNodo(info, info.sf, resultado, new Set(), 0);
    return resultado;
  };

  const endpointsDePagina = (archivoPagina) => {
    const info = analizarArchivo(archivoPagina);
    const resultado = info.exportaciones.has('default')
      ? endpointsDeExport(archivoPagina, 'default')
      : endpointsDeArchivoCompleto(archivoPagina);
    // Contrato explícito para operaciones delegadas a contextos/providers.
    // Se siguen referencias a servicios reales: no se duplican URLs ni métodos.
    const contrato = info.exportaciones.get('consumidoresApi');
    if (contrato?.tipo === 'obj') {
      for (const miembro of contrato.miembros.keys()) fusionar(resultado, endpointsDeExport(archivoPagina, 'consumidoresApi', miembro));
    }
    return resultado;
  };

  // ── Ejecución ──────────────────────────────────────────────────────────────────────────────────────────────────

  const paginas = listarArchivos(PAGES).filter((a) => !/[\\/]components[\\/]/.test(path.relative(PAGES, a)));
  const componentes = {};

  for (const archivo of paginas.sort()) {
    const nombre = path.basename(archivo, path.extname(archivo));
    const { endpoints } = endpointsDePagina(archivo);
    componentes[nombre] = [...(componentes[nombre] || []), ...endpoints.values()];
  }

  // Orden y deduplicación estables (el archivo se versiona: no debe cambiar sin cambios de código).
  const salida = { version: 1, componentes: {} };
  for (const nombre of Object.keys(componentes).sort()) {
    const unicos = new Map(componentes[nombre].map((e) => [`${e.method} ${e.path}`, { method: e.method, path: e.path }]));
    const ordenados = [...unicos.values()].sort((a, b) => (a.path === b.path ? a.method.localeCompare(b.method) : a.path.localeCompare(b.path)));
    if (ordenados.length) salida.componentes[nombre] = ordenados;
  }

  const contenido = `${JSON.stringify(salida, null, 2)}\n`;
  const previo = esArchivo(SALIDA) ? fs.readFileSync(SALIDA, 'utf8') : null;
  const cambio = previo !== contenido;
  if (cambio) {
    fs.mkdirSync(path.dirname(SALIDA), { recursive: true });
    fs.writeFileSync(SALIDA, contenido, 'utf8');
  }

  const conEndpoints = Object.keys(salida.componentes).length;
  const totalEndpoints = Object.values(salida.componentes).reduce((n, lista) => n + lista.length, 0);

  if (depurarPagina) {
    const archivo = paginas.find((a) => path.basename(a, path.extname(a)) === depurarPagina);
    if (archivo) {
      const porFuente = new Map();
      for (const e of endpointsDePagina(archivo).endpoints.values()) porFuente.set(e.fuente, (porFuente.get(e.fuente) || 0) + 1);
      for (const [fuente, n] of [...porFuente].sort((a, b) => b[1] - a[1])) console.log(`${n}\t${fuente}`);
    }
  }

  if (!silencioso) {
    console.log(`[manifiesto-endpoints] ${paginas.length} páginas analizadas, ${conEndpoints} con endpoints (${totalEndpoints} en total)${cambio ? ' — actualizado' : ' — sin cambios'}.`);
    if (sinResolverNodos.size) {
      console.log(`[manifiesto-endpoints] ${sinResolverNodos.size} llamadas no se pudieron resolver estáticamente (URL o método dinámicos); `
        + 'esas las cubre la grabadora en tiempo de ejecución.');
    }
  }
  return { paginas: paginas.length, conEndpoints, totalEndpoints, sinResolver: sinResolverNodos.size, cambio };
}

// Ejecución directa por consola.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  generarManifiesto();
}
