// Monta un componente .tsx SIN navegador para fijar su comportamiento: hooks de React y JSX simulados, services,
// toasts y componentes visuales sustituidos. Los hooks propios (app/hooks) y las utilidades se ejecutan de verdad.
// El árbol resultante son objetos { type, props, key }; los eventos se disparan invocando las props.
// No hace peticiones: cada llamada a un service se anota en globalThis.__comp.llamadas.
import { build } from 'esbuild';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const outDir = mkdtempSync(path.join(tmpdir(), 'mabs-componentes-'));
let contador = 0;

const MOCK_REACT = `
const rt = () => globalThis.__comp.runtime;
export const useState = (inicial) => {
  const r = rt(); const i = r.indice++;
  if (!(i in r.slots)) r.slots[i] = typeof inicial === 'function' ? inicial() : inicial;
  const fijar = (v) => { const sig = typeof v === 'function' ? v(r.slots[i]) : v; if (!Object.is(sig, r.slots[i])) { r.slots[i] = sig; r.sucio = true; } };
  return [r.slots[i], (r.setters[i] ||= fijar)];
};
const cambiaron = (a, b) => !a || !b || a.length !== b.length || a.some((x, n) => !Object.is(x, b[n]));
export const useEffect = (efecto, deps) => {
  const r = rt(); const i = r.indice++;
  if (!r.slots[i] || cambiaron(r.slots[i].deps, deps)) r.pendientes.push({ i, efecto, deps });
};
export const useMemo = (crear, deps) => {
  const r = rt(); const i = r.indice++;
  if (!r.slots[i] || cambiaron(r.slots[i].deps, deps)) r.slots[i] = { deps, valor: crear() };
  return r.slots[i].valor;
};
export const useCallback = (fn, deps) => useMemo(() => fn, deps);
export const useRef = (inicial) => useMemo(() => ({ current: inicial }), []);
export const lazy = (cargar) => cargar;
export const Suspense = 'Suspense';
export default { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense };
`;
const MOCK_JSX = `
export const Fragment = 'Fragment';
export const jsx = (type, props, key) => ({ type, props: props || {}, key });
export const jsxs = jsx;
export const jsxDEV = jsx;
`;
const MOCK_TOAST = `
const anotar = (tipo) => (mensaje) => globalThis.__comp.toasts.push({ tipo, mensaje: String(mensaje) });
export const toast = { success: anotar('success'), error: anotar('error'), info: anotar('info'), warning: anotar('warning'), warn: anotar('warning') };
`;
const mockService = (nombres) => `
const registrar = (metodo) => (...args) => {
  globalThis.__comp.llamadas.push({ metodo, args });
  const impl = globalThis.__comp.servicio[metodo];
  if (!impl) return Promise.reject(new Error('sin simular: ' + metodo));
  return Promise.resolve().then(() => impl(...args));
};
const servicio = new Proxy({}, { get: (_, metodo) => registrar(String(metodo)) });
export default servicio;
${nombres.map((n) => `export const ${n} = servicio;`).join('\n')}
`;

const resolverArchivo = (base) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
  .map((ext) => base + ext)
  .find((p) => existsSync(p) && /\.(ts|tsx)$/.test(p));

/** Nombres importados (default y con llaves) desde `especificador` en el texto de un archivo. */
function nombresImportados(texto, especificador) {
  const nombres = new Set();
  const esc = especificador.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of texto.matchAll(new RegExp(`import\\s+([^;'"]*?)\\s+from\\s+['"]${esc}['"]`, 'g'))) {
    const llaves = m[1].match(/\{([^}]*)\}/);
    for (const parte of (llaves?.[1] || '').split(',')) {
      const p = parte.trim();
      if (p && !p.startsWith('type ')) nombres.add(p.split(/\s+as\s+/)[0]);
    }
  }
  return [...nombres];
}

/**
 * @param {string} rutaComponente Ruta del .tsx relativa a la raíz del front.
 * @param {{ servicios?: string[], reales?: RegExp }} opciones `reales`: módulos .tsx que sí se ejecutan.
 */
export async function cargarComponente(rutaComponente) {
  const entrada = path.join(root, rutaComponente);
  const plugin = {
    name: 'componente-simulado',
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        if (args.kind === 'entry-point') return null;
        const p = args.path;
        if (p === 'react') return { path: p, namespace: 'sim-react' };
        if (p === 'react/jsx-runtime' || p === 'react/jsx-dev-runtime') return { path: p, namespace: 'sim-jsx' };
        if (p === 'react-toastify') return { path: p, namespace: 'sim-toast' };
        const datos = { importer: args.importer, spec: p };
        if (/\/services\//.test(p) || /^\.\.?\/.*Service$/.test(p)) return { path: p, namespace: 'sim-service', pluginData: datos };
        if (/useBloqueoFormulario$/.test(p)) return { path: p, namespace: 'sim-bloqueo' };
        const base = p.startsWith('@/') ? path.join(srcDir, p.slice(2)) : p.startsWith('.') ? path.resolve(args.resolveDir, p) : null;
        const archivo = base && resolverArchivo(base);
        // Hooks, utilidades y constantes propias: código real. Componentes y librerías: sustitutos.
        if (archivo && archivo.endsWith('.ts')) return { path: archivo };
        return { path: p, namespace: 'sim-stub', pluginData: datos };
      });
      b.onLoad({ filter: /.*/, namespace: 'sim-react' }, () => ({ contents: MOCK_REACT, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-jsx' }, () => ({ contents: MOCK_JSX, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-toast' }, () => ({ contents: MOCK_TOAST, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-bloqueo' }, () => ({ contents: 'export const useBloqueoFormulario = () => ({ soloLectura: false });', loader: 'js' }));
      const todos = () => b.__textos;
      b.onLoad({ filter: /.*/, namespace: 'sim-service' }, (args) => ({
        contents: mockService(todos().nombres(args.path).filter((n) => /[sS]ervice$/.test(n)))
          // Helpers con nombre importados desde un service (no son el objeto service): sustituto inerte.
          + todos().nombres(args.path).filter((n) => /^(get|es|format)[A-Z]/.test(n) && !/[sS]ervice$/.test(n))
            .map((n) => `;export const ${n} = (x) => x?.iud;`).join(''),
        loader: 'js',
      }));
      b.onLoad({ filter: /.*/, namespace: 'sim-stub' }, (args) => {
        const nombres = todos().nombres(args.path);
        const defecto = path.basename(args.path).replace(/\.(tsx|ts)$/, '');
        return { contents: `export default ${JSON.stringify(defecto)};\n${nombres.map((n) => `export const ${n} = ${JSON.stringify(n)};`).join('\n')}`, loader: 'js' };
      });
      const leidos = new Set([entrada]);
      b.onStart(() => {});
      b.__textos = {
        nombres(especificador) {
          const todosNombres = new Set();
          for (const f of leidos) for (const n of nombresImportados(readFileSync(f, 'utf8'), especificador)) todosNombres.add(n);
          return [...todosNombres];
        },
      };
      b.onLoad({ filter: /\.(ts|tsx)$/, namespace: 'file' }, (args) => { leidos.add(args.path); return null; });
    },
  };
  const salida = await build({
    entryPoints: [entrada], bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22',
    jsx: 'automatic', logLevel: 'silent', plugins: [plugin], define: { 'import.meta.env': '{}' },
  });
  const archivo = path.join(outDir, `componente-${contador++}.mjs`);
  writeFileSync(archivo, salida.outputFiles[0].text, 'utf8');
  return (await import(pathToFileURL(archivo).href)).default;
}

const esperar = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Monta el componente con services simulados. Devuelve utilidades para consultar el árbol y disparar eventos. */
export function montar(Componente, propsIniciales = {}, servicio = {}) {
  const runtime = { slots: {}, setters: {}, pendientes: [], indice: 0, sucio: false };
  const estado = { runtime, llamadas: [], toasts: [], servicio };
  let props = propsIniciales;
  let arbol;
  const renderizar = () => {
    globalThis.__comp = estado;
    runtime.indice = 0; runtime.sucio = false; runtime.pendientes = [];
    arbol = Componente(props);
    for (const { i, efecto, deps } of runtime.pendientes) {
      runtime.slots[i]?.limpiar?.();
      runtime.slots[i] = { deps, limpiar: null };
      const limpiar = efecto();
      if (typeof limpiar === 'function') runtime.slots[i].limpiar = limpiar;
    }
  };
  const asentar = async () => {
    for (let vuelta = 0; vuelta < 20; vuelta += 1) {
      await esperar();
      if (runtime.sucio) renderizar();
      else if (vuelta > 2) break;
    }
  };
  renderizar();
  const buscar = (predicado) => {
    const encontrados = [];
    const visitar = (nodo) => {
      if (Array.isArray(nodo)) return nodo.forEach(visitar);
      if (!nodo || typeof nodo !== 'object' || !nodo.props) return undefined;
      if (predicado(nodo)) encontrados.push(nodo);
      return Object.values(nodo.props).forEach((v) => { if (v && typeof v === 'object') visitar(v); });
    };
    visitar(arbol);
    return encontrados;
  };
  const texto = (nodo) => {
    if (nodo === null || nodo === undefined || typeof nodo === 'boolean') return '';
    if (Array.isArray(nodo)) return nodo.map(texto).join('');
    if (typeof nodo !== 'object') return String(nodo);
    return texto(nodo.props?.children);
  };
  return {
    llamadas: estado.llamadas,
    toasts: estado.toasts,
    servicio: estado.servicio,
    asentar,
    buscar,
    uno: (tipo, filtro = () => true) => {
      const n = buscar((x) => x.type === tipo && filtro(x.props, x))[0];
      if (!n) throw new Error(`No se encontró <${tipo}>`);
      return n.props;
    },
    boton: (etiqueta) => {
      const n = buscar((x) => ['Button', 'button', 'AlertDialogAction'].includes(x.type) && (x.props.title === etiqueta || texto(x).trim() === etiqueta))[0];
      if (!n) throw new Error(`No se encontró el botón "${etiqueta}"`);
      return n.props;
    },
    texto: () => texto(arbol),
    actualizar: async (nuevas) => { props = { ...props, ...nuevas }; globalThis.__comp = estado; renderizar(); await asentar(); },
    desmontar: () => { for (const s of Object.values(runtime.slots)) s?.limpiar?.(); },
  };
}
