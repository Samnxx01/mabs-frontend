// Renderiza GobernanzaFormFieldsInner SIN navegador con contextos aleatorios (pero reproducibles) y deja, por
// escenario, el árbol pintado y la traza de lo que hace cada manejador. Sirve para comparar antes y después de
// sacarle lógica: los valores que devuelve el contexto dependen solo de (semilla, nombre, argumentos).
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { cargarProveedor } from './trazaProveedor.mjs';

const carpeta = path.join(process.cwd(), 'src', 'app', 'presentation', 'pages', 'admin', 'gobernanza');
const REALES = /pages\/admin\/gobernanza\/campos-formulario\/|services\/gobernanza\/|utils\/(esDios|entityPublicId)|hooks\/gobernanza\/formulario\/|pages\/admin\/gobernanza\/(parametrosGobernanzaPureHelpers|gobernanzaEntityId|diosReglaRecursosJerarquia|diosReglaAyudaHelpers|tenantGlobalSelectHelpers|tenantSuperAdminInsertEndpoints)\./;

export const cargarFormulario = (rutaFuente = path.join(carpeta, 'GobernanzaFormFieldsInner.tsx')) =>
  cargarProveedor(readFileSync(rutaFuente, 'utf8'), carpeta, { reales: REALES, exportar: 'GobernanzaFormFieldsInner' });

const PREFIJO = '__tsa_scope__:';
const H = ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', '507f1f77bcf86cd799439013'];
const hash = (texto) => { let h = 2166136261; for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const generador = (semilla) => {
  let s = semilla >>> 0;
  const n = (max) => {
    // mulberry32: reparte bien también con módulos pequeños.
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % max;
  };
  return { n, de: (l) => l[n(l.length)], si: (p = 50) => n(100) < p, lista: (max, f) => Array.from({ length: n(max + 1) }, (_, i) => f(i)) };
};

const IDS_ENDPOINT = [
  'perm-admin-tenant-global', 'perm-admin-tenant-global-actualizar-sa', 'perm-admin-tenant-global-actualizar-tg',
  'perm-listar-herencias', 'perm-admin-tenant-global-listar', 'perm-admin-tenant-global-desactivar', 'perm-admin-tenant-global-eliminar',
  'perm-usuario-tenant-global', 'corp-crear-catalogo', 'tenant-crear-global-reglas', 'tenant-actualizar-global-reglas',
  'tenant-desactivar-global-reglas', 'tenant-eliminar-global-reglas', 'tenant-crear-dios-reglas', 'tenant-actualizar-dios-reglas',
  'tenant-crear-global-usuario', 'tenant-crear-global-admin', 'tenant-actualizar-global', 'tenant-global-actualizar-propio',
  'tenant-superadmin-desactivar', 'tenant-superadmin-eliminar', 'tenant-crear-superadmin-documento', 'otro',
];
const NOMBRES = ['accionesUsu', 'contexto', 'contextoDefi', 'coporativo', 'dominioDinamico', 'dominioTenatGlobales', 'heredaGlobal',
  'herenciaAsociada', 'id', 'json', 'nvlGeneracionTenant', 'ownerType', 'permisos', 'politicasRuntime', 'rolGlobal', 'rolesMabs',
  'securityPlatform', 'tenantCorporativo', 'tenantGlobal', 'tenantGlobalId', 'tenantGlobalRef', 'tenantSuperAdmin', 'tipo_tenant',
  'x-regla-id', 'apisDominios', 'apis', 'otro'];
const ID = [...H, ...H, ...H, 'a', 'b', 'c', '__tsa_scope__:507f1f77bcf86cd799439011', '__tsa_scope__:507f1f77bcf86cd799439012', '__tsa_scope__:507f1f77bcf86cd799439011', '507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', ' a ', ''];
const TEXTO = ['', 'LIBRE', 'DIOS', 'NVL 0', 'NVL 1', 'NVL 2', 'Tenant global', 'Tenant corporativo', 'view', 'api', 'View'];

/** Fabrica el contexto de un escenario. `claves` son los nombres que desestructura el componente. */
function fabricarContexto(semilla, claves, anotar, endpoint) {
  const r = generador(semilla);
  const id = () => r.de(ID);
  const opcion = () => ({ id: id(), label: r.de(TEXTO) || 'x', rol: r.de(['DIOS', 'dios', 'ADMIN', undefined]), tipoContexto: r.de(TEXTO), corporativo: id(), meta: r.si() ? { nvl: r.de(['0', '1', '2', '']), tipo: r.de(['LIBRE', 'TENANT_GLOBAL', 'TENANT_CORPORATIVO']) } : undefined });
  const opciones = (max = 4) => r.lista(max, opcion);
  const porEndpoint = (f) => (r.si(80) ? { [endpoint]: f() } : {});
  const nodo = (nivel = 0) => ({ _id: id(), name: r.de(['Zeta', 'alfa', 'Beta', '']), path: r.de(['/a', '', '/b']), tipoNodo: r.de(['FORMULARIO', 'MODULO', 'SUITE', '']), tipoNodoId: r.si() ? { codigo: 'MABS', nombre: r.de(['FORMULARIO', 'MODULO', 'SUITE', 'VISTA']), order: r.n(5) } : undefined, acciones: r.si() ? r.lista(2, () => ({ _id: id(), etiquetas: r.de(['ver', '']), method: r.de(['GET', '']) })) : undefined, children: nivel < 3 && r.si(65) ? r.lista(3, () => nodo(nivel + 1)) : [] });
  const ref = () => r.de([id(), { _id: id(), name: 'n', label: 'l', path: '/p', method: 'M', etiquetas: 'e' }, { iud: id() }, null]);
  const regla = () => ({ generacionTenatGlobales: r.si(70) ? r.lista(2, () => r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', ...H])) : undefined, id: id(), iud: id(), securityPlatform: r.de([true, false, undefined]), recurso: r.si(70) ? r.lista(4, ref) : undefined, accionesUsu: r.si(70) ? r.lista(3, ref) : undefined, politicasRuntimeIds: r.si(60) ? r.lista(3, ref) : undefined, tenantSuperAdmin: r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']), tenantSuperAdminId: r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']), tenantGlobal: r.si() ? id() : undefined, contextoDefi: r.si() ? ref() : undefined, label: 'regla' });
  const catalogoReglas = Object.fromEntries(r.lista(6, () => [id(), regla()]));
  const herencia = () => ({ _id: id(), iud: r.si() ? id() : undefined, usuarioId: r.de([id(), { _id: id() }, null]), tenantGlobal: r.de([id(), { _id: id(), correo: r.de(['x@y', '']), label: r.de(['TG', '']) }, null]), tenantCorporativo: r.de([id(), { _id: id(), label: 'TC' }, null]), vistas: r.si(70) ? r.lista(3, ref) : undefined, acciones: r.si(70) ? r.lista(3, ref) : undefined, fuenteHerencia: r.de(['regla', 'tenantSuperAdmin', 'tenantGlobal', undefined]) });
  const counter = () => ({ id: r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']), tenantSuperAdminId: r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', ' 507f1f77bcf86cd799439011 ']), codigoPadre: r.de([null, undefined, '', 'p']), codigoJerarquia: r.de(['SA-1', '']), usuarioNombre: r.de(['Ana', '']), usuarioCorreo: r.de(['a@x', '']), label: 'SA', securityPlatform: r.de([true, false, undefined]), nvlGeneracionTenantId: id() });
  const herenciasPorId = () => Object.fromEntries(r.lista(4, () => [id(), herencia()]));
  const valorCampo = (nombre) => {
    const g = generador(hash(`${semilla}|campo|${nombre}`));
    if (nombre === 'accionesUsu') return g.de(['', 'a', 'a, b', 'a,,c ']);
    return g.si(30) ? '' : g.de(ID);
  };
  const datos = {
    acciones: r.lista(4, () => ({ id: id(), label: 'acc', method: r.de(['GET', '']) })),
    catalogItems: r.lista(3, () => ({ id: id(), esDefault: r.si(), nombre: 'n', codigo: 'c', label: 'l' })),
    catalogItemsLoaded: r.si(), catalogSeedRunning: r.si(), loadingData: r.si(30), diosRecursosJerarquiaLoading: r.si(),
    contextos: opciones(), diosRecursosByFormId: Object.fromEntries(r.lista(3, () => [id(), { name: r.de(['Zeta', 'alfa']), path: '/c', suiteName: 'S', moduloName: r.de(['M', '']), tipo: 'FORMULARIO' }])),
    diosRecursosJerarquiaFlat: r.si(45) ? r.lista(5, () => ({ _id: id(), name: r.de(['Zeta', 'alfa']), path: r.de(['/x', '']), suiteName: r.de(['S', '']), moduloName: r.de(['M', '']), tipo: 'FORMULARIO' })) : [],
    diosRecursosJerarquiaTree: r.lista(3, () => ({ id: id(), _id: id(), name: 's', modulos: r.lista(3, () => ({ _id: id(), name: 'm', formularios: r.lista(3, () => ({ _id: id(), name: 'f', path: '/f' })) })) })),
    diosReglaAccionesSeleccion: { ...porEndpoint(() => r.lista(3, id)), 'tenant-crear-dios-reglas': r.lista(3, id) },
    diosReglaRecursosSeleccion: porEndpoint(() => r.lista(4, id)),
    herenciaAsociadaDataByEndpoint: porEndpoint(herenciasPorId), herenciaAsociadaOptionsByEndpoint: porEndpoint(() => opciones()),
    herenciasExistentesPorTG: Object.fromEntries(r.lista(5, () => [id(), r.lista(3, herencia)])),
    herenciasPorUsuario: Object.fromEntries(r.lista(5, () => [id(), r.lista(3, herencia)])),
    herenciasUsuario: r.lista(3, herencia), jerarquiaSaCounters: r.lista(4, counter), politicasRuntimeCatalog: r.lista(4, () => ({ id: id(), iud: id() })),
    ruleCatalog: catalogoReglas, rutasJerarquia: r.lista(3, () => nodo()),
    saFilterByEndpoint: porEndpoint(() => r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', ''])), suiteSelByEndpoint: porEndpoint(id), loadingHerenciasPorUsuario: Object.fromEntries(r.lista(3, () => [id(), r.si(30)])),
    syncInfoByEndpoint: porEndpoint(() => r.de([null, { sincronizacionPermitida: r.si(), sincronizacionResumen: { contextos: r.n(3) }, sincronizacion: r.lista(2, () => ({ tenantGlobal: id(), rutasNoAgregadasTotal: r.n(4) })) }])),
    syncRunningByEndpoint: {}, tenantActualizarPrefillLoading: r.si(20), tenantCorpErrorByEndpoint: porEndpoint(() => r.de(['', 'mal'])),
    tenantCorpLoadingByEndpoint: porEndpoint(() => r.si()), tenantFilterByEndpoint: porEndpoint(id),
    tenantGlobalActor: r.si(10) ? null : { rol: r.de(['DIOS', 'dios', ' Dios ', 'ADMIN', '']), tenantSuperAdminId: r.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', '', ' 507f1f77bcf86cd799439011 ']), tenantGlobalId: r.de(['a', 'b', '']), tenantCorporativoId: r.de(['c', '']), corporativoJerarquiaAutoId: r.de(['', 'a', 'zz']) },
    tenantGlobalSelects: r.si(5) ? {} : { nvlGeneracionTenant: opciones(), coporativo: r.si(30) ? [opcion()] : opciones(), rolesMabs: opciones(), rolGlobal: opciones(), rolesGlobales: opciones(), tipo_tenant: opciones(), ownerType: opciones(), apisDominios: opciones(), apis: opciones(), accionesUsu: opciones(), tenantGlobalRef: opciones() },
    tenantGlobales: opciones(5), tenantSuperAdminsJerarquiaCounters: r.lista(7, counter), usuariosDestinoSel: porEndpoint(() => r.lista(3, id)),
    usuariosDisponibles: porEndpoint(() => r.lista(7, opcion)), vistas: r.lista(3, () => ({ id: id(), label: 'v', path: r.de(['/v', '']) })),
    loadingUsuarios: porEndpoint(() => r.si()),
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: new Set(['perm-admin-tenant-global-actualizar-sa', 'perm-admin-tenant-global-actualizar-tg', ...(r.si(20) ? ['perm-admin-tenant-global'] : [])]),
    ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA: new Set(r.si() ? ['perm-admin-tenant-global-actualizar-sa'] : ['perm-admin-tenant-global-actualizar-tg']),
    TENANT_SUPERADMIN_SCOPE_PREFIX: PREFIJO, saJerarquiaConCorporativo: r.si(), esJwtSoloTenantSuperAdmin: r.si(60),
    scopeJwtSaAlcanceJerarquiaValidado: r.si(), saJerarquiaTieneCorporativoEnCountersEfectivo: r.de([true, false, undefined]),
    tenantActualizarLoadedIdRef: { current: 'previo' }, tenantActualizarLabelsRef: { current: r.si() ? { tipo_tenant: 'Pre', rolesMabs: 'Pre' } : {} },
    tenantUpdateTargets: opciones(), dominioPorSaMap: porEndpoint(() => 'dom'),
  };
  const BOOLEANAS = /^(actorEs|actualizarReglasGlobalesSoloLectura|consultaReglas|diosReglaAlcanceFormularioEditable|endpointDisponibleParaScope|modoSoloLectura|permiteReglaDios|reglaSinTenant)/;
  const respuestas = (nombre, args) => {
    const g = generador(hash(`${semilla}|${nombre}|${JSON.stringify(args, (k, v) => (typeof v === 'function' ? 'fn' : v))}`));
    const op = () => g.lista(4, (i) => ({ id: g.de(ID), label: `o${i}`, rol: 'x', securityPlatform: g.si() }));
    if (nombre === 'getFieldValue') return valorCampo(args[1]);
    if (BOOLEANAS.test(nombre)) return g.si(50);
    if (nombre === 'getDiosReglaTenantsSel') return g.lista(2, () => g.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012', H[0]]));
    if (nombre === 'getDiosReglaUsuariosPorTenantSel') return { [H[0]]: g.lista(1, () => 'u1'), [H[1]]: [] };
    if (nombre === 'getPermisosCatalog') return { vistasCatalogo: g.lista(4, () => ({ id: g.de(ID) })), accionesCatalogo: [] };
    if (nombre === 'getReglasPoliticasRuntimeSel') return g.lista(2, () => g.de(ID));
    if (nombre === 'getReglasFiltradasPorTenant') return Object.keys(catalogoReglas).filter(() => g.si(70)).map((k) => ({ id: k, label: k }));
    if (nombre === 'findReglaJerarquiaPorSa') return g.si(60) ? { id: g.de([...Object.keys(catalogoReglas), 'nueva']), label: 'sa' } : undefined;
    if (nombre === 'getCorporativoByHerencia') return g.si() ? 'Corp' : null;
    if (nombre === 'resolveSaJerarquiaMetasVisibles') return [];
    if (nombre === 'resolveSaIdCanonicoParaReglas') return g.de(['507f1f77bcf86cd799439011', '']);
    if (nombre === 'resolveDominioTenatPorSa') return g.de(['dom', '']);
    if (nombre === 'politicaRuntimeId') return String(args[0]?.iud || '').trim();
    if (nombre === 'politicaRuntimeLabel') return `pol ${args[0]?.iud}`;
    if (nombre === 'refreshReglasCatalogoPorSaActualizar') return Promise.resolve({ rulesMap: { nueva: regla() } });
    if (nombre === 'buildDiosReglaSaMetasMap') return new Map(g.lista(2, () => [g.de(['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']), { id: '507f1f77bcf86cd799439011', label: 'm' }]));
    if (/^render/.test(nombre)) return `<${nombre}>`;
    if (/^get/.test(nombre)) return op();
    return undefined;
  };
  const previos = () => ({ [endpoint]: ['a', 'b'], 'tenant-crear-dios-reglas': ['a'] });
  const contexto = {};
  for (const nombre of claves) {
    if (nombre in datos) contexto[nombre] = datos[nombre];
    else if (/^set/.test(nombre) && !['setFieldValue', 'setCatalogSelectionFor', 'setDiosReglaTenantsSelFor', 'setDiosReglaUsuariosPorTenantFor', 'setPermisos'].includes(nombre)) {
      contexto[nombre] = (v) => anotar(nombre, typeof v === 'function' ? v(previos()) : v);
    } else contexto[nombre] = (...args) => { anotar(nombre, ...args); return respuestas(nombre, args); };
  }
  return contexto;
}

/** Expande los componentes de campos reales extraidos del formulario; los controles externos siguen simulados. */
function expandirCampos(nodo) {
 if(Array.isArray(nodo))return nodo.map(expandirCampos);
 if(!nodo||typeof nodo!=='object'||!nodo.props)return nodo;
 if(typeof nodo.type==='function'&&/^GobernanzaCampo/.test(nodo.type.name))return expandirCampos(nodo.type(nodo.props));
 return {...nodo,props:{...nodo.props,children:expandirCampos(nodo.props.children)}};
}

const serializar = (v) => {
  if (typeof v === 'function') return `[fn ${v.name}]`;
  if (v instanceof Set) return { set: [...v] };
  if (v instanceof Map) return { map: [...v] };
  if (v === undefined) return '[undefined]';
  if (typeof v === 'number' && Number.isNaN(v)) return '[NaN]';
  if (Array.isArray(v)) return v.map(serializar);
  if (v && typeof v === 'object') {
    if (v.type !== undefined && v.props) return { t: typeof v.type === 'string' ? v.type : v.type.name || 'externo', k: serializar(v.key), p: serializar(v.props) };
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, serializar(v[k])]));
  }
  return v;
};

const manejadores = (nodo, salida = []) => {
  if (Array.isArray(nodo)) nodo.forEach((n) => manejadores(n, salida));
  else if (nodo && typeof nodo === 'object' && nodo.props) {
    for (const [nombre, v] of Object.entries(nodo.props)) {
      if (typeof v === 'function' && /^on[A-Z]/.test(nombre)) salida.push({ nombre, fn: v, props: nodo.props });
      else if (v && typeof v === 'object') manejadores(v, salida);
    }
  }
  return salida;
};

const valoresDe = (nodo, salida = []) => {
  if (Array.isArray(nodo)) nodo.forEach((n) => valoresDe(n, salida));
  else if (nodo && typeof nodo === 'object' && nodo.props) {
    if (nodo.type === 'option' && nodo.props.value) salida.push(nodo.props.value);
    valoresDe(nodo.props.children, salida);
  }
  return salida;
};

const argumentos = (m, semilla) => {
  const g = generador(semilla);
  const opciones = valoresDe(m.props.children);
  const valor = opciones.length ? g.de(opciones) : g.de(ID);
  if (/^on(Change|KeyDown)$/.test(m.nombre)) return [[{ target: { value: valor, checked: true } }], [{ target: { value: '', checked: false } }], [{ target: { value: '__tsa_scope__:507f1f77bcf86cd799439011', checked: true } }]];
  if (m.nombre === 'onClick') return [[{}]];
  if (m.nombre === 'onToggleIds') return [[['a', 'z'], true], [['a'], false]];
  if (m.nombre === 'onChangeSeleccion') return [[['a']]];
  return [[valor], ['']];
};

/** Claves que el componente toma del contexto (leídas del propio fuente original). */
export const clavesDeContexto = (fuente) => {
  const fuentes=[fuente,...readdirSync(path.join(carpeta,'campos-formulario')).filter(n=>n.endsWith('.tsx')).map(n=>readFileSync(path.join(carpeta,'campos-formulario',n),'utf8'))];
  const claves=fuentes.flatMap(texto=>[...texto.matchAll(/const\s*\{([^}]+)\}\s*=\s*(?:contexto|useParametrosGobernanzaCtx\(\))/g)].flatMap(m=>m[1].split(',').map(x=>x.trim()).filter(Boolean)));
  if(!claves.length)throw new Error('No se encontraron campos del contexto.');return [...new Set(claves)];
};

/** Ejecuta un escenario: pinta, y dispara cada manejador del árbol anotando sus efectos. */
export async function ejecutarEscenario(Componente, claves, semilla) {
  const r = generador(semilla);
  const idEndpoint = IDS_ENDPOINT[semilla % IDS_ENDPOINT.length];
  const campo = (name) => ({ name, label: `L-${name}`, required: r.si(), placeholder: r.si() ? 'ph' : undefined, type: name === 'permisos' ? 'permisos' : name === 'politicasRuntime' ? 'politicasRuntime' : r.de(['text', 'text', 'text', 'textarea', 'json']) });
  const endpoint = { id: idEndpoint, fields: NOMBRES.filter(() => r.si(45)).map(campo) };
  let traza = [];
  const anotar = (...d) => traza.push(serializar(d));
  const contexto = fabricarContexto(semilla, claves, anotar, idEndpoint);
  const runtime = { slots: {}, setters: {}, pendientes: [], indice: 0, sucio: false };
  const instalar = () => {
    globalThis.__prov = { runtime, anotar, externo: (nombre, args) => { if (/useParametrosGobernanzaCtx$/.test(nombre)) return contexto; anotar(nombre, ...args); return undefined; } };
  };
  const pintar = () => { instalar(); runtime.indice = 0; return Componente({ endpoint, opts: r.si(8) ? { omitGenericFields: true } : undefined }); };
  const resultado = { endpoint: idEndpoint };
  try {
    runtime.slots[0] = r.si(40) ? r.de(['a', 'ZETA', '/b', ' ']) : '';
    const arbol = expandirCampos(pintar());
    resultado.arbol = serializar(arbol);
    resultado.alPintar = traza;
    resultado.eventos = [];
    for (const m of manejadores(arbol)) {
      for (const args of argumentos(m, semilla + resultado.eventos.length)) {
        traza = [];
        instalar();
        let error;
        try { m.fn(...args); } catch (e) { error = e.message; }
        await new Promise((s) => setImmediate(s));
        resultado.eventos.push({ nombre: m.nombre, traza, error, ref: contexto.tenantActualizarLoadedIdRef?.current });
      }
    }
  } catch (e) {
    resultado.error = e.message;
    resultado.alPintar = traza;
  }
  return resultado;
}
