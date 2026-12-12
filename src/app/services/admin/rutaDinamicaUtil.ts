/**
 * Reglas puras para buscar en el catálogo la metadata de una ruta sin componente físico.
 */
import type { RouteCatalogItem } from '@/app/services/routeService';

/** Garantiza la barra inicial. */
export const normalizePath = (value: string): string => {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

/** Variantes con y sin el prefijo /admin bajo las que puede estar registrada la ruta. */
export const toAdminCandidatePaths = (pathname: string): string[] => {
  const normalized = normalizePath(pathname);
  const candidates = [normalized];

  if (normalized.startsWith('/admin/')) {
    candidates.push(normalized.replace(/^\/admin/, ''));
  } else {
    candidates.push(`/admin${normalized === '/' ? '' : normalized}`);
  }

  return Array.from(new Set(candidates.map(normalizePath)));
};

/** Primera ruta del catálogo que corresponde al path pedido, o null. */
export const buscarRutaEnCatalogo = (catalog: RouteCatalogItem[], pathname: string): RouteCatalogItem | null => {
  const candidates = toAdminCandidatePaths(pathname);
  return catalog.find((route) => candidates.includes(normalizePath(route.path))) || null;
};
