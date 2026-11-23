import { toast } from 'react-toastify';
import { previewRoute, type Route, type TipoNodoRuta } from '@/app/services/routesService';
import { normalizeMongoId, resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { normalizeRoutePath } from '@/app/services/routePathNormalizer';
import { CounterRouteIndex } from './gestionRutasTipos';

/**
 * Resolutores puros de Gestión de Rutas: leen la ruta, el tipo de nodo o el catálogo que reciben y devuelven
 * un valor, sin tocar estado de React ni hacer llamadas HTTP. Se pueden probar de forma aislada.
 */
export const resolveRouteId = (route: Route): string => resolveRouteApiId(route);

export const resolveNodeTypeId = (nodeType: TipoNodoRuta | any): string =>
  normalizeMongoId(nodeType);

export const resolveActionIds = (route: Route): string[] => {
  const raw = (route as any)?.acciones;
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => normalizeMongoId(item))
      .filter(Boolean);
  }
  if (typeof raw === 'string') return [String(raw).trim()].filter(Boolean);
  return [normalizeMongoId(raw)].filter(Boolean);
};

export const resolveParentId = (route: Route): string | null => {
  const parent = route?.padreId as any;
  if (!parent) return null;
  if (typeof parent === 'string') return parent;
  return String(parent?._id || parent?.iud || '');
};

/** padreId directo o último ancestor cuando el listado no trae padreId poblado. */

export const resolveRouteParentIdFromDoc = (route: Route): string | null => {
  const direct = resolveParentId(route);
  if (direct) return direct;

  const ancestors = (route as any)?.ancestors;
  if (Array.isArray(ancestors) && ancestors.length > 0) {
    for (let i = ancestors.length - 1; i >= 0; i -= 1) {
      const id = normalizeMongoId(ancestors[i]);
      if (id) return id;
    }
  }
  return null;
};

/** Padre directo alineado a countertiponodorutas; fallback padreId/ancestors/root. */

export const getRouteIdentitySet = (route?: Route | null): Set<string> => {
  const values = [
    String(route?._id || '').trim(),
    String(route?.iud || '').trim(),
    resolveRouteId(route as Route),
  ].filter(Boolean);
  return new Set(values);
};

export const slugify = (value: string): string =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const normalizePath = (value: string): string => {
  if (!value) return '';
  const clean = value.trim().replace(/\/+/g, '/');
  return clean.startsWith('/') ? clean : `/${clean}`;
};

export const normalizeNodeTypeCode = (value: string): string =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^A-Z0-9 -]/g, '');

export const joinPath = (basePath: string, segment: string): string => {
  const base = normalizePath(basePath || '/');
  const seg = String(segment || '').replace(/^\/+/, '');
  if (!seg) return base;
  return base === '/' ? `/${seg}` : `${base}/${seg}`;
};

export const getSuiteLabel = (route: Route): string =>
  String(route.name || '').trim() || 'Sin nombre';

export const matchesNodeOptionSearch = (route: Route, search: string, label: string): boolean => {
  const normalizedSearch = String(search || '').trim().toLowerCase();
  if (!normalizedSearch) return true;
  const searchableText = [label, route.name, route.path].filter(Boolean).join(' ').toLowerCase();
  return searchableText.includes(normalizedSearch);
};

export const resolveInheritedRouteId = (route: Route): string | null => {
  const inherited = route?.heredaDeRuta as any;
  if (!inherited) return null;
  if (typeof inherited === 'string') return inherited;
  return String(inherited?._id || inherited?.iud || '');
};

export const normalizeActionMethodLabel = (method = '', etiqueta = ''): string => {
  const combined = `${method} ${etiqueta}`.trim();
  const match = combined.match(/\b(GET|POST|PUT|PATCH|DELETE)\b/i);
  if (match) return match[1].toUpperCase();
  return String(method || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
};

export const resolvePreviewPath = (routePath: string): string => {
  const normalized = normalizeRoutePath(routePath || '');
  if (!normalized || normalized === '/') return '/';
  return normalized;
};

export const handlePreviewRoute = async (route: Route): Promise<void> => {
  try {
    const routeId = resolveRouteId(route);
    if (!routeId) {
      toast.error('No se pudo resolver el id de la ruta');
      return;
    }

    const response = await previewRoute(routeId);
    if (!response?.success || !response?.data?.path) {
      toast.error('No se pudo resolver la ruta a visualizar');
      return;
    }

    const previewPath = resolvePreviewPath(response.data.path);
    window.open(previewPath, '_blank', 'noopener,noreferrer');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'No autorizado para visualizar esta ruta';
    toast.error(message);
  }
};

export const hasCounterRouteIndexData = (index: CounterRouteIndex): boolean =>
  Object.keys(index.parentByRouteId).length > 0 ||
  Object.keys(index.nivelOrderByRouteId).length > 0 ||
  Object.keys(index.tipoNodoIdByRouteId).length > 0;
