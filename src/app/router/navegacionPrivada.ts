/** React Router conserva la ubicación operativa en history.state.masked.
 * Ocultar la URL no sustituye autorización ni cifra el estado del navegador. */
type Ubicacion = { pathname: string; search: string; hash: string };
const instaladas = new WeakSet<Window>();

export function ubicacionVisible(location: Ubicacion): Ubicacion {
  let pathname = location.pathname;
  if (/^\/membresia\/pago\/[^/]+\/?$/i.test(pathname)) pathname = '/membresia/pago';
  if (/^\/recuperar\/[^/]+\/?$/i.test(pathname)) pathname = '/recuperar-contrasena';
  return { pathname, search: '', hash: /[=?]/.test(location.hash) ? '' : location.hash };
}

function esUbicacion(value: unknown): value is Ubicacion {
  if (!value || typeof value !== 'object') return false;
  const data = value as Ubicacion;
  return typeof data.pathname === 'string' && data.pathname.startsWith('/')
    && typeof data.search === 'string' && typeof data.hash === 'string';
}

export function leerUbicacionNavegacion(target: Window): Ubicacion {
  const masked: unknown = target.history.state?.masked;
  if (esUbicacion(masked)) {
    const visible = ubicacionVisible(masked);
    if (visible.pathname === target.location.pathname && visible.hash === target.location.hash && !target.location.search) return masked;
  }
  return { pathname: target.location.pathname, search: target.location.search, hash: target.location.hash };
}

export function getNavigationSearch(): string {
  return typeof window === 'undefined' ? '' : leerUbicacionNavegacion(window).search;
}

export function getNavigationHash(): string {
  return typeof window === 'undefined' ? '' : leerUbicacionNavegacion(window).hash;
}

export function instalarNavegacionPrivada(target: Window): void {
  if (instaladas.has(target)) return;
  const history = target.history;
  const push = history.pushState.bind(history);
  const replace = history.replaceState.bind(history);
  const escribir = (original: History['pushState'], data: unknown, unused: string, value?: string | URL | null): void => {
    if (value == null) { original(data, unused, value); return; }
    const url = new URL(String(value), target.location.href);
    if (url.origin !== target.location.origin) { original(data, unused, value); return; }
    const location = { pathname: url.pathname, search: url.search, hash: url.hash };
    const visible = ubicacionVisible(location);
    const state: Record<string, unknown> = data && typeof data === 'object' ? { ...data } : { usr: data };
    delete state.masked;
    if (location.pathname !== visible.pathname || location.search || location.hash !== visible.hash) state.masked = location;
    original(state, unused, visible.pathname + visible.hash);
  };
  // Una entrada ya enmascarada (recarga) conserva el contexto operativo.
  const initial = leerUbicacionNavegacion(target);
  escribir(replace, history.state, '', initial.pathname + initial.search + initial.hash);
  history.pushState = (data, unused, url) => escribir(push, data, unused, url);
  history.replaceState = (data, unused, url) => escribir(replace, data, unused, url);
  instaladas.add(target);
}
