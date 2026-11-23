// Empaqueta un módulo de servicio con la capa de red SIMULADA (apiFetch, apiFetchPublic, axiosClient, axios y fetch).
// Ninguna petición sale a la red: cada llamada se registra en globalThis.__calls y responde con globalThis.__resp.
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const apiBase = path.join(srcDir, 'app', 'services', 'api');
const outDir = mkdtempSync(path.join(tmpdir(), 'mabs-servicios-'));
let contador = 0;

const MOCK_API = `
const registrar = (fn, a) => { (globalThis.__calls ||= []).push({ fn, a }); return globalThis.__error ? Promise.reject(globalThis.__error) : Promise.resolve(globalThis.__resp); };
export const apiFetch = (...a) => registrar('apiFetch', a);
export const apiFetchPublic = (...a) => registrar('apiFetchPublic', a);
export const axiosClient = new Proxy({}, { get: (_, metodo) => (...a) => registrar('axiosClient.' + String(metodo), a) });
export const persistHybridSpaPath = () => {};
export const clearHybridSpaPath = () => {};
export const resolveSeguridadRutasFetchOptions = () => {
  let hasToken = false;
  try { hasToken = Boolean(String(globalThis.localStorage?.getItem('token') || '').trim()); } catch {}
  return { useAuth: hasToken, logoutOn401: hasToken };
};
`;
const MOCK_AXIOS = `
const registrar = (fn, a) => { (globalThis.__calls ||= []).push({ fn, a }); return globalThis.__error ? Promise.reject(globalThis.__error) : Promise.resolve(globalThis.__resp); };
const axios = new Proxy(function () {}, { get: (_, metodo) => (...a) => registrar('axios.' + String(metodo), a), apply: (_, __, a) => registrar('axios', a) });
export default axios;
`;

// Cliente de sockets simulado: ningun servicio abre conexiones reales durante las pruebas.
const MOCK_SOCKET = `
const socket = { on() { return socket; }, off() { return socket; }, once() { return socket; }, emit() { return socket; }, connect() { return socket; }, disconnect() { return socket; }, close() { return socket; }, connected: false, id: 'simulado', io: { on() {}, off() {} } };
export const io = () => socket;
export const Manager = function () { return {}; };
export const Socket = function () { return socket; };
export default io;
`;

const redSimulada = {
  name: 'red-simulada',
  setup(b) {
    b.onResolve({ filter: /.*/ }, (args) => {
      if (args.path === 'axios') return { path: 'axios', namespace: 'mock-axios' };
      if (args.path === 'socket.io-client') return { path: 'socket.io-client', namespace: 'mock-socket' };
      let abs = null;
      if (args.path.startsWith('@/')) abs = path.join(srcDir, args.path.slice(2));
      else if (args.path.startsWith('.')) abs = path.resolve(args.resolveDir, args.path);
      if (abs && abs.replace(/\\/g, '/').replace(/\.(ts|tsx|js)$/, '') === apiBase.replace(/\\/g, '/')) {
        return { path: 'api', namespace: 'mock-api' };
      }
      return null;
    });
    b.onLoad({ filter: /.*/, namespace: 'mock-api' }, () => ({ contents: MOCK_API, loader: 'js' }));
    b.onLoad({ filter: /.*/, namespace: 'mock-socket' }, () => ({ contents: MOCK_SOCKET, loader: 'js' }));
    b.onLoad({ filter: /.*/, namespace: 'mock-axios' }, () => ({ contents: MOCK_AXIOS, loader: 'js' }));
  },
};

/**
 * Carga un servicio (ruta relativa a la raíz del front) con la red simulada.
 * `extra` es código TS opcional que se añade al módulo (mismo ámbito que el servicio).
 */
export async function cargarServicio(rutaServicio, extra = '') {
  const abs = path.join(root, rutaServicio);
  const texto = readFileSync(abs, 'utf8');
  // import.meta.env vacío por defecto (módulos dependientes lo leen); las claves usadas por el servicio llevan un valor simulado.
  const define = { 'import.meta.env': '{}' };
  for (const m of texto.matchAll(/import\.meta\.env\.([A-Z0-9_]+)/g)) define[`import.meta.env.${m[1]}`] = JSON.stringify(`simulado-${m[1]}`);
  const salida = await build({
    stdin: { contents: `${texto}\n${extra}`, resolveDir: path.dirname(abs), loader: 'ts', sourcefile: abs },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    logLevel: 'silent',
    plugins: [redSimulada],
    define,
  });
  const archivo = path.join(outDir, `servicio-${contador++}.mjs`);
  writeFileSync(archivo, salida.outputFiles[0].text, 'utf8');
  return import(pathToFileURL(archivo).href);
}

/** Reinicia el registro de llamadas y fija la respuesta simulada del "servidor". */
export function prepararRed(respuesta, error = null) {
  globalThis.__calls = [];
  globalThis.__resp = respuesta;
  globalThis.__error = error;
  globalThis.fetch = (...a) => {
    globalThis.__calls.push({ fn: 'fetch', a });
    return Promise.resolve(globalThis.__resp);
  };
}

/** Serializa las llamadas registradas (las funciones se representan como [fn]) para comparar. */
export function llamadasSerializadas() {
  return JSON.parse(JSON.stringify(globalThis.__calls, (_, v) => (typeof v === 'function' ? '[fn]' : v === undefined ? '[undefined]' : v)));
}
