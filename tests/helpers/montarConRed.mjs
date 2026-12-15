// Como montarComponente.mjs, pero ejecuta de verdad hooks Y services (.ts) y solo simula la red (services/api),
// los sockets, SweetAlert y los componentes visuales (.tsx y librerías). Sin navegador y sin peticiones reales.
// Cada llamada HTTP queda en globalThis.__comp.llamadas como { metodo: 'apiFetch', args: [url, opciones] }.
import { build } from 'esbuild';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const outDir = mkdtempSync(path.join(tmpdir(), 'mabs-pantallas-'));
let contador = 0;

// El mismo runtime de hooks que usa montar() de montarComponente.mjs.
const arnes = readFileSync(path.join(root, 'tests', 'helpers', 'montarComponente.mjs'), 'utf8');
const bloque = (nombre) => arnes.match(new RegExp(`const ${nombre} = \`([\\s\\S]*?)\`;`))[1];

const MOCK_API = `
const registrar = (metodo) => (...args) => {
  globalThis.__comp.llamadas.push({ metodo, args });
  return Promise.resolve().then(() => globalThis.__comp.servicio.red(String(args[0]), args[1] || {}));
};
export const apiFetch = registrar('apiFetch');
export const apiFetchPublic = registrar('apiFetchPublic');
export const axiosClient = {};
export const persistHybridSpaPath = () => {};
export const clearHybridSpaPath = () => {};
export const resolveSeguridadRutasFetchOptions = () => ({});
`;
const MOCK_SWAL = `export const swalFire = async (o) => { globalThis.__comp.toasts.push({ tipo: 'swal', mensaje: String(o.title) }); return { isConfirmed: true }; };`;
const MOCK_SOCKET = `
export const reconectarSocket = () => {};
export const obtenerSocket = () => null;
export const useRealtimeConnectionStatus = () => true;
`;

const resolverArchivo = (base) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
  .map((ext) => base + ext)
  .find((p) => existsSync(p) && /\.(ts|tsx)$/.test(p));

function nombresImportados(archivos, especificador) {
  const nombres = new Set();
  const esc = especificador.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const f of archivos) {
    for (const m of readFileSync(f, 'utf8').matchAll(new RegExp(`import\\s+([^;'"]*?)\\s*from\\s*['"]${esc}['"]`, 'g'))) {
      for (const parte of (m[1].match(/\{([^}]*)\}/)?.[1] || '').split(',')) {
        const p = parte.trim();
        if (p && !p.startsWith('type ')) nombres.add(p.split(/\s+as\s+/)[0]);
      }
    }
  }
  return [...nombres];
}

/** @param {string} rutaComponente Ruta del .tsx relativa a la raíz del front. */
export async function cargarPantalla(rutaComponente, { componentesReales = [] } = {}) {
  const entrada = path.join(root, rutaComponente);
  const reales = new Set(componentesReales.map((p) => path.join(root, p)));
  const leidos = new Set([entrada, ...reales]);
  const plugin = {
    name: 'pantalla-simulada',
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        if (args.kind === 'entry-point') return null;
        const p = args.path;
        if (p === 'react') return { path: p, namespace: 'sim-react' };
        if (p === 'react/jsx-runtime' || p === 'react/jsx-dev-runtime') return { path: p, namespace: 'sim-jsx' };
        if (p === 'react-toastify') return { path: p, namespace: 'sim-toast' };
        if (/\/lib\/sweetalert$/.test(p)) return { path: p, namespace: 'sim-swal' };
        if (/socketService$|useRealtimeConnectionStatus$/.test(p)) return { path: p, namespace: 'sim-socket' };
        if (/(^@\/app\/services\/|^\.\.?\/(.*\/)?)api$/.test(p)) return { path: p, namespace: 'sim-api' };
        const base = p.startsWith('@/') ? path.join(srcDir, p.slice(2)) : p.startsWith('.') ? path.resolve(args.resolveDir, p) : null;
        const archivo = base && resolverArchivo(base);
        if (archivo && reales.has(archivo)) return { path: archivo };
        // El catálogo de acciones gobernadas es de presentación (iconos): va simulado como los componentes.
        if (archivo && archivo.endsWith('.ts') && !/[\\/](components[\\/]ui|presentation[\\/]actions)[\\/]/.test(archivo)) return { path: archivo };
        return { path: p, namespace: 'sim-stub' };
      });
      b.onLoad({ filter: /.*/, namespace: 'sim-react' }, () => ({ contents: bloque('MOCK_REACT'), loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-jsx' }, () => ({ contents: componentesReales.length
        ? bloque('MOCK_JSX').replace('(type, props, key) => ({ type, props: props || {}, key })', `(type, props, key) => typeof type === "function" && ${JSON.stringify(componentesReales.map((p) => path.basename(p, '.tsx')))}.includes(type.name) ? type(props || {}) : ({ type, props: props || {}, key })`)
        : bloque('MOCK_JSX'), loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-toast' }, () => ({ contents: bloque('MOCK_TOAST'), loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-api' }, () => ({ contents: MOCK_API, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-swal' }, () => ({ contents: MOCK_SWAL, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-socket' }, () => ({ contents: MOCK_SOCKET, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-stub' }, (args) => {
        const defecto = path.basename(args.path).replace(/\.(tsx|ts)$/, '');
        const nombres = nombresImportados(leidos, args.path);
        return { contents: `export default ${JSON.stringify(defecto)};\n${nombres.map((n) => `export const ${n} = ${JSON.stringify(n)};`).join('\n')}`, loader: 'js' };
      });
      b.onLoad({ filter: /\.(ts|tsx)$/, namespace: 'file' }, (args) => { leidos.add(args.path); return null; });
    },
  };
  const salida = await build({
    entryPoints: [entrada], bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22',
    jsx: 'automatic', logLevel: 'silent', plugins: [plugin], define: { 'import.meta.env': '{}' },
  });
  const archivo = path.join(outDir, `pantalla-${contador++}.mjs`);
  writeFileSync(archivo, salida.outputFiles[0].text, 'utf8');
  return (await import(pathToFileURL(archivo).href)).default;
}

/** `window` mínimo para los hooks que escuchan eventos del navegador. */
export function prepararVentana() {
  const oyentes = new Map();
  globalThis.window = {
    addEventListener: (t, f) => oyentes.set(t, f),
    removeEventListener: (t) => oyentes.delete(t),
    dispatchEvent: () => true,
    confirm: () => true,
  };
  return oyentes;
}

/** Árbol comparable: funciones como '[fn]' y sin los nodos indicados (modales cargados bajo demanda). */
export function serializarArbol(nodo, omitir = () => false) {
  if (nodo === null || nodo === undefined || nodo === false || nodo === true) return null;
  if (Array.isArray(nodo)) return nodo.map((n) => serializarArbol(n, omitir)).filter((n) => n !== null);
  if (typeof nodo === 'function') return '[fn]';
  if (typeof nodo !== 'object') return nodo;
  if (nodo instanceof Set) return ['[set]', ...nodo];
  if (nodo.props) {
    if (omitir(nodo)) return null;
    return { t: typeof nodo.type === 'function' ? '[componente]' : String(nodo.type), k: nodo.key, p: serializarArbol({ ...nodo.props }, omitir) };
  }
  return Object.fromEntries(Object.entries(nodo).map(([k, v]) => [k, serializarArbol(v, omitir)]));
}

