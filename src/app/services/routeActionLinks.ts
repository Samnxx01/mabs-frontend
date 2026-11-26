import type { Route } from './routesService';

/** Destino real de la vista, sin sustituir el path por el nombre del componente. */
export function resolveRoutePageLink(route: Pick<Route, 'path'>): string | undefined {
  const path = String(route.path || '').trim();
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\s]/.test(path)) return undefined;
  return path;
}

/** Los destinos se administran en rutasSeguridad; nunca se inventa una URL. */
export function resolveRouteActionLink(routes: Route[], component: string, rutaId: string): string | undefined {
  if (!rutaId) return undefined;
  const candidates = routes.filter((route) => route.component === component && route.estadoRuta !== false);
  // Una configuración ambigua debe corregirse en Gestión de Rutas.
  if (candidates.length !== 1) return undefined;
  const path = candidates[0].path;
  if (!path?.startsWith('/') || path.startsWith('//') || /[\\\s]/.test(path)) return undefined;
  const url = new URL(path, 'https://mabs.invalid');
  if (url.origin !== 'https://mabs.invalid') return undefined;
  url.searchParams.set('rutaId', rutaId);
  return `${url.pathname}${url.search}${url.hash}`;
}
