// Monta un proveedor de React SIN navegador y deja una TRAZA ordenada de todo lo que hace hacia fuera:
// llamadas a módulos externos, localStorage/sessionStorage, listeners, canales, temporizadores y setters de estado.
// Los módulos que se indiquen en `reales` (hooks y services del propio proveedor) se ejecutan de verdad.
// Sirve para fijar el comportamiento de los proveedores y para compararlos antes y después de moverles código.
import { build } from 'esbuild';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const outDir = mkdtempSync(path.join(tmpdir(), 'mabs-proveedores-'));
let contador = 0;

const MOCK_REACT = `
const g = () => globalThis.__prov;
export const createContext = () => ({ Provider: 'Provider' });
export const useContext = () => null;
export const useState = (inicial) => {
  const r = g().runtime; const i = r.indice++;
  if (!(i in r.slots)) r.slots[i] = typeof inicial === 'function' ? inicial() : inicial;
  const fijar = (v) => {
    const sig = typeof v === 'function' ? v(r.slots[i]) : v;
    g().anotar('setState', i, sig);
    if (!Object.is(sig, r.slots[i])) { r.slots[i] = sig; r.sucio = true; }
  };
  return [r.slots[i], (r.setters[i] ||= fijar)];
};
const cambiaron = (a, b) => !a || !b || a.length !== b.length || a.some((x, n) => !Object.is(x, b[n]));
export const useEffect = (efecto, deps) => {
  const r = g().runtime; const i = r.indice++;
  if (!r.slots[i] || cambiaron(r.slots[i].deps, deps)) r.pendientes.push({ i, efecto, deps });
};
// Sin DOM no hay diferencia de momento entre ambos efectos.
export const useLayoutEffect = useEffect;
export const useMemo = (crear, deps) => {
  const r = g().runtime; const i = r.indice++;
  if (!r.slots[i] || cambiaron(r.slots[i].deps, deps)) r.slots[i] = { deps, valor: crear() };
  return r.slots[i].valor;
};
export const useCallback = (fn, deps) => useMemo(() => fn, deps);
export const useRef = (inicial) => useMemo(() => ({ current: inicial }), []);
export default { createContext, useContext, useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef };
`;
const MOCK_JSX = `
export const Fragment = 'Fragment';
export const jsx = (type, props, key) => ({ type, props: props || {}, key });
export const jsxs = jsx;
export const jsxDEV = jsx;
`;

const resolverArchivo = (base) => ['', '.ts', '.tsx', '/index.ts']
  .map((ext) => base + ext)
  .find((p) => existsSync(p) && /\.(ts|tsx)$/.test(p));

/** Nombres importados desde cada especificador en los archivos leídos (para fabricar los sustitutos). */
function importaciones(texto, mapa) {
  for (const m of texto.matchAll(/import\s+([^;'"]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
    const clave = m[2].split('/').pop();
    const actual = mapa.get(clave) || { nombres: new Set(), defecto: false, espacio: false };
    if (!m[1].startsWith('type ')) {
      if (/^\s*\*/.test(m[1])) actual.espacio = m[1];
      const antes = m[1].split('{')[0].trim().replace(/,$/, '');
      if (antes && !antes.startsWith('*')) actual.defecto = true;
      for (const parte of (m[1].match(/\{([^}]*)\}/)?.[1] || '').split(',')) {
        const p = parte.trim();
        if (p && !p.startsWith('type ')) actual.nombres.add(p.split(/\s+as\s+/)[0]);
      }
    }
    mapa.set(clave, actual);
  }
}

/**
 * @param {string} fuente Texto del proveedor (puede ser una copia antigua).
 * @param {string} dirResolucion Carpeta desde la que se resuelven sus imports relativos.
 * @param {{ reales: RegExp, miembros?: Record<string, string[]> }} opciones
 *  `reales`: rutas de módulo que se ejecutan de verdad; `miembros`: métodos de los módulos usados con `import * as`.
 */
export async function cargarProveedor(fuente, dirResolucion, { reales, miembros = {}, exportar }) {
  const mapa = new Map();
  const esReal = (archivo) => reales.test(archivo.split(path.sep).join('/'));
  const archivoDe = (especificador, dir) => {
    const base = especificador.startsWith('@/') ? path.join(srcDir, especificador.slice(2))
      : especificador.startsWith('.') ? path.resolve(dir, especificador) : null;
    return base && resolverArchivo(base);
  };
  // Se recorren de antemano los módulos reales para conocer todos los nombres que hay que sustituir.
  const vistos = new Set();
  const recorrer = (texto, dir) => {
    importaciones(texto, mapa);
    for (const m of texto.matchAll(/from\s*['"]([^'"]+)['"]/g)) {
      const archivo = archivoDe(m[1], dir);
      if (archivo && esReal(archivo) && !vistos.has(archivo)) {
        vistos.add(archivo);
        recorrer(readFileSync(archivo, 'utf8'), path.dirname(archivo));
      }
    }
  };
  recorrer(fuente, dirResolucion);
  const plugin = {
    name: 'proveedor-simulado',
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        const p = args.path;
        if (p === 'react') return { path: p, namespace: 'sim-react' };
        if (p === 'react/jsx-runtime' || p === 'react/jsx-dev-runtime') return { path: p, namespace: 'sim-jsx' };
        const archivo = archivoDe(p, args.resolveDir);
        if (archivo && esReal(archivo)) return { path: archivo };
        return { path: p.split('/').pop(), namespace: 'sim-externo' };
      });
      b.onLoad({ filter: /.*/, namespace: 'sim-react' }, () => ({ contents: MOCK_REACT, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-jsx' }, () => ({ contents: MOCK_JSX, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'sim-externo' }, (args) => {
        const info = mapa.get(args.path) || { nombres: new Set(), defecto: false };
        const nombres = new Set([...info.nombres, ...(miembros[args.path] || [])]);
        const objeto = (prefijo) => `new Proxy({}, { get: (_, m) => (...a) => globalThis.__prov.externo(${JSON.stringify(prefijo)} + String(m), a) })`;
        const lineas = [...nombres].map((n) => {
          if (/^[A-Z0-9_]+$/.test(n)) return `export const ${n} = ${JSON.stringify(`const:${n}`)};`;
          if (n === 'toast') return `export const toast = ${objeto('toast.')};`;
          return `export const ${n} = (...a) => globalThis.__prov.externo(${JSON.stringify(`${args.path}.${n}`)}, a);`;
        });
        if (info.defecto) {
          lineas.push(`export default ${objeto(`${args.path}.default.`)};`);
        }
        return { contents: lineas.join('\n'), loader: 'js' };
      });
    },
  };
  const salida = await build({
    stdin: { contents: fuente, resolveDir: dirResolucion, loader: 'tsx', sourcefile: path.join(dirResolucion, 'proveedor.tsx') },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22',
    jsx: 'automatic', logLevel: 'silent', plugins: [plugin], define: { 'import.meta.env': '{}' },
  });
  const archivo = path.join(outDir, `proveedor-${contador++}.mjs`);
  writeFileSync(archivo, salida.outputFiles[0].text, 'utf8');
  const modulo = await import(pathToFileURL(archivo).href);
  if (exportar) return modulo[exportar];
  return modulo.default ?? modulo.AuthProvider;
}

const serializar = (v) => JSON.parse(JSON.stringify(v === undefined ? '[undefined]' : v, (clave, x) => {
  if (typeof x === 'function') return '[fn]';
  if (x === undefined) return '[undefined]';
  if (clave === 'addedAt' || clave === 'at') return '[fecha]';
  if (x instanceof Set) return [...x];
  return x;
}) ?? 'null');

/**
 * Prepara un «navegador» falso y monta el proveedor.
 * `externos[nombre](...args)` define la respuesta de cada módulo externo (sin definir: devuelve undefined).
 */
export function montarProveedor(Proveedor, { externos = {}, local = {}, sesion = {}, conBroadcast = true, visible = 'visible' } = {}) {
  const traza = [];
  const anotar = (tipo, ...datos) => traza.push([tipo, ...datos.map(serializar)]);
  const runtime = { slots: {}, setters: {}, pendientes: [], indice: 0, sucio: false };
  const oyentes = new Map();
  const canales = [];
  const intervalos = new Map();
  const observadores = [];
  const estilos = new Map();
  const almacen = (nombre, inicial) => {
    const datos = new Map(Object.entries(inicial));
    return {
      datos,
      getItem: (k) => { anotar(`${nombre}.get`, k); return datos.has(k) ? datos.get(k) : null; },
      setItem: (k, v) => { anotar(`${nombre}.set`, k, k.startsWith('cart') ? JSON.parse(v) : v); datos.set(k, String(v)); },
      removeItem: (k) => { anotar(`${nombre}.remove`, k); datos.delete(k); },
    };
  };
  const emisor = (nombre) => ({
    addEventListener: (tipo, fn) => { anotar(`${nombre}.on`, tipo); (oyentes.get(`${nombre}:${tipo}`) || oyentes.set(`${nombre}:${tipo}`, new Set()).get(`${nombre}:${tipo}`)).add(fn); },
    removeEventListener: (tipo, fn) => { anotar(`${nombre}.off`, tipo, Boolean(oyentes.get(`${nombre}:${tipo}`)?.has(fn))); oyentes.get(`${nombre}:${tipo}`)?.delete(fn); },
  });
  class Canal {
    constructor(nombre) { anotar('canal.nuevo', nombre); this.onmessage = null; canales.push(this); }
    postMessage(m) { anotar('canal.enviar', m); }
    close() { anotar('canal.cerrar'); this.cerrado = true; }
  }
  const almacenLocal = almacen('local', local);
  const almacenSesion = almacen('sesion', sesion);
  const win = {
    ...emisor('window'),
    dispatchEvent: (e) => { anotar('window.emitir', e.type, e.detail); return true; },
    location: { reload: () => anotar('window.recargar') },
    setInterval: (fn, ms) => { anotar('window.setInterval', ms); const id = intervalos.size + 1; intervalos.set(id, fn); return id; },
    clearInterval: (id) => { anotar('window.clearInterval', id); intervalos.delete(id); },
  };
  if (conBroadcast) win.BroadcastChannel = Canal;
  const doc = {
    ...emisor('document'),
    visibilityState: visible,
    documentElement: {
      style: {
        setProperty: (k, v) => { anotar('estilo.poner', k, v); estilos.set(k, v); },
        removeProperty: (k) => { anotar('estilo.quitar', k); estilos.delete(k); },
      },
    },
  };
  const estado = {
    runtime,
    anotar,
    externo: (nombre, args) => {
      anotar(nombre, ...args);
      return externos[nombre]?.(...args);
    },
  };
  const instalar = () => {
    globalThis.__prov = estado;
    globalThis.window = win;
    globalThis.document = doc;
    globalThis.localStorage = almacenLocal;
    globalThis.sessionStorage = almacenSesion;
    globalThis.BroadcastChannel = Canal;
    globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
    globalThis.MutationObserver = class {
      constructor(fn) { this.fn = fn; observadores.push(this); }
      observe(_, opciones) { anotar('observador.observar', opciones); }
      disconnect() { anotar('observador.desconectar'); }
    };
  };
  instalar();
  let arbol;
  const renderizar = () => {
    runtime.indice = 0; runtime.sucio = false; runtime.pendientes = [];
    arbol = Proveedor({ children: null });
    for (const { i, efecto, deps } of runtime.pendientes) {
      runtime.slots[i]?.limpiar?.();
      runtime.slots[i] = { deps, limpiar: null };
      const limpiar = efecto();
      if (typeof limpiar === 'function') runtime.slots[i].limpiar = limpiar;
    }
  };
  const asentar = async () => {
    for (let vuelta = 0; vuelta < 40; vuelta += 1) {
      await new Promise((r) => setImmediate(r));
      if (runtime.sucio) renderizar();
      else if (vuelta > 4) break;
    }
  };
  renderizar();
  return {
    traza,
    estilos,
    asentar,
    renderizar,
    arbol: () => arbol,
    valor: () => arbol.props.value,
    local: () => Object.fromEntries(globalThis.localStorage.datos),
    ponerLocal: (k, v) => globalThis.localStorage.datos.set(k, v),
    emitir: (destino, evento = {}) => [...(oyentes.get(destino) || [])].forEach((fn) => fn(evento)),
    emitirCanal: () => canales.filter((c) => !c.cerrado && c.onmessage).forEach((c) => c.onmessage({ data: {} })),
    tic: () => [...intervalos.values()].forEach((fn) => fn()),
    mutar: () => observadores.forEach((o) => o.fn([])),
    desmontar: () => Object.keys(runtime.slots).forEach((i) => runtime.slots[i]?.limpiar?.()),
  };
}
