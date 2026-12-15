// Monta un hook con el React REAL (react-dom) sobre un contenedor DOM mínimo, sin navegador.
// A diferencia de montarHookPuro, respeta la semántica de React: los setState durante el render repiten el
// render antes de pintar, un bucle acaba en «Too many re-renders» y `commits` solo guarda lo que se pintó.
// El código del hook se transpila y se ejecuta en este mismo «realm»; cada dependencia externa se simula.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as React from 'react';
import ts from 'typescript';

const raiz = process.cwd();
const src = path.join(raiz, 'src');

// react-dom solo necesita estas piezas del DOM cuando el árbol no crea ningún nodo (la sonda devuelve null).
const documento = { nodeType: 9, nodeName: '#document', activeElement: null, addEventListener() {}, removeEventListener() {} };
documento.documentElement = { nodeType: 1, nodeName: 'HTML', style: {} };
documento.createElement = () => ({ nodeType: 1, style: {}, setAttribute() {}, addEventListener() {} });
const ventanaBase = { document: documento, HTMLIFrameElement: class {}, addEventListener() {}, removeEventListener() {} };
documento.defaultView = ventanaBase;
globalThis.window ??= ventanaBase;
globalThis.document ??= documento;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = await import('react-dom/client');

const contenedor = () => ({
  nodeType: 1, nodeName: 'DIV', tagName: 'DIV', namespaceURI: 'http://www.w3.org/1999/xhtml',
  ownerDocument: documento, textContent: '', addEventListener() {}, removeEventListener() {},
});

const resolverTs = (base) => ['.ts', '.tsx', '/index.ts'].map((ext) => base + ext).find((p) => existsSync(p));
const clave = (archivo) => `@/${path.relative(src, archivo).replace(/\\/g, '/').replace(/(\/index)?\.tsx?$/, '')}`;

/**
 * Carga un módulo TS de `src/`.
 * @param {string} ruta Ruta desde la raíz del front.
 * @param {Record<string, any>} modulos Sustitutos por especificador (`@/...` cubre también el import relativo).
 * @param {Record<string, any>} globales Globales propios del módulo (window, localStorage...).
 * Los módulos propios no sustituidos se cargan de verdad; una librería sin sustituto es un error. Sin red.
 */
export function cargar(ruta, modulos = {}, globales = {}) {
  const cache = new Map();
  const entorno = {
    fetch: () => { throw new Error('Las pruebas no pueden usar la red'); },
    ...globales,
  };
  const cargarArchivo = (archivo) => {
    if (cache.has(archivo)) return cache.get(archivo);
    const codigo = ts.transpileModule(readFileSync(archivo, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
      fileName: archivo,
    }).outputText;
    const exports = {};
    cache.set(archivo, exports);
    // Marca los sustitutos como ES para que `import x from` lea su `default` y no el objeto entero.
    const sustituto = (nombre) => Object.assign(modulos[nombre], { __esModule: true });
    const requerir = (nombre) => {
      if (nombre === 'react' && !('react' in modulos)) return React;
      if (nombre in modulos) return sustituto(nombre);
      const base = nombre.startsWith('@/') ? path.join(src, nombre.slice(2))
        : nombre.startsWith('.') ? path.resolve(path.dirname(archivo), nombre) : null;
      const destino = base && resolverTs(base);
      if (!destino) throw new Error(`Import sin simular: ${nombre} (desde ${clave(archivo)})`);
      if (clave(destino) in modulos) return sustituto(clave(destino));
      return cargarArchivo(destino);
    };
    new Function('exports', 'require', ...Object.keys(entorno), codigo)(exports, requerir, ...Object.values(entorno));
    return exports;
  };
  return cargarArchivo(path.join(raiz, ruta));
}

/**
 * Monta `useHook(props)` y devuelve utilidades para leer lo pintado y actuar sobre él.
 * @returns `actual` (último resultado pintado), `commits`, `actuar`, `actualizar`, `asentar`, `desmontar`.
 */
export async function montar(useHook, propsIniciales) {
  const commits = [];
  const errores = [];
  let props = propsIniciales;
  function Sonda({ entrada }) {
    const resultado = useHook(entrada);
    React.useLayoutEffect(() => { commits.push(resultado); });
    return null;
  }
  const root = createRoot(contenedor(), { onUncaughtError: (e) => errores.push(e) });
  const comprobar = () => { if (errores.length) throw errores[0]; };
  const actuar = async (accion) => {
    let salida;
    await React.act(async () => { salida = await accion?.(); });
    comprobar();
    return salida;
  };
  await actuar(() => { root.render(React.createElement(Sonda, { entrada: props })); });
  return {
    commits,
    get actual() { return commits.at(-1); },
    actuar,
    /** Deja correr las promesas pendientes y pinta lo que cambien. */
    asentar: () => actuar(() => new Promise((resolve) => setImmediate(resolve))),
    /** Cambia las props (se mezclan con las anteriores). */
    actualizar: (cambios) => actuar(() => {
      props = { ...props, ...cambios };
      root.render(React.createElement(Sonda, { entrada: props }));
    }),
    desmontar: () => actuar(() => root.unmount()),
  };
}

/** Promesa que se resuelve o rechaza desde fuera, para ordenar las respuestas de la «red». */
export function diferida() {
  let resolve; let reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
}

/** Función simulada que anota cada llamada en `.llamadas`. */
export function espia(impl = () => undefined) {
  const fn = (...args) => { fn.llamadas.push(args); return impl(...args); };
  fn.llamadas = [];
  return fn;
}

/** Sustitutos de react-toastify y sonner que guardan los avisos mostrados. */
export function avisosSimulados() {
  const lista = [];
  const toast = Object.fromEntries(['success', 'error', 'info', 'warning', 'warn']
    .map((tipo) => [tipo, (mensaje) => { lista.push([tipo, String(mensaje)]); }]));
  return { lista, modulos: { 'react-toastify': { toast }, sonner: { toast } } };
}
