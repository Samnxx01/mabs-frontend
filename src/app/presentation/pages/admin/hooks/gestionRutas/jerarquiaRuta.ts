import { resolveRouteId, resolveParentId, resolveRouteParentIdFromDoc, getRouteIdentitySet } from '../gestionRutasResolvers';
import { type Route } from '@/app/services/routesService';
import { type RutaPoblada } from '../gestionRutasTipos';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import { getComponentLabel } from '@/app/router/componentRegistry';
import type { useGestionRutasContadorJerarquia } from '../useGestionRutasContadorJerarquia';

/** Índice de jerarquía construido a partir de los contadores de rutas. */
type CounterRouteIndex = ReturnType<typeof useGestionRutasContadorJerarquia>['counterRouteIndex'];

type Contexto = {
  routes: Route[];
  counterRouteIndex: CounterRouteIndex;
  counterJerarquiaSuites: Route[];
  counterJerarquiaModulos: Route[];
  counterJerarquiaFormularios: Route[];
};

/** Resolución del padre, búsqueda, nombre jerárquico y filtro por texto de las rutas cargadas. */
export function crearJerarquiaRuta({
  routes, counterRouteIndex, counterJerarquiaSuites, counterJerarquiaModulos, counterJerarquiaFormularios,
}: Contexto) {
  const resolveTableParentId = (route: Route): string | null => {
    const routeId = resolveRouteId(route);
    if (routeId && routeId in counterRouteIndex.parentByRouteId) {
      return counterRouteIndex.parentByRouteId[routeId];
    }

    const direct = resolveParentId(route);
    if (direct) return direct;

    const ancestors = (route as RutaPoblada)?.ancestors;
    if (Array.isArray(ancestors) && ancestors.length > 0) {
      const parentId = normalizeMongoId(ancestors[ancestors.length - 1]);
      if (parentId) return parentId;
    }

    const rootId = normalizeMongoId((route as RutaPoblada)?.root);
    if (rootId && (!Array.isArray(ancestors) || ancestors.length === 0)) {
      return rootId;
    }

    return resolveRouteParentIdFromDoc(route);
  };

  const findRouteByAnyId = (id: string | null | undefined): Route | undefined => {
    const normalized = String(id || '').trim();
    if (!normalized) return undefined;
    const fromRoutes = routes.find((route) => getRouteIdentitySet(route).has(normalized));
    if (fromRoutes) return fromRoutes;
    const counterPools = [
      ...counterJerarquiaSuites,
      ...counterJerarquiaModulos,
      ...counterJerarquiaFormularios,
    ];
    return counterPools.find((route) => getRouteIdentitySet(route).has(normalized));
  };

  const getRouteNameById = (id: string | null | undefined): string => {
    if (!id) return '-';
    const found = findRouteByAnyId(String(id));
    return found?.name || '-';
  };

  const getRouteHierarchyLabel = (route: Route): string => {
    const hierarchyNames: string[] = [];
    let current: Route | undefined = route;
    let safety = 0;

    while (current && safety < 10) {
      hierarchyNames.unshift(String(current.name || '').trim() || 'Sin nombre');
      const parentId = resolveParentId(current);
      if (!parentId) break;
      current = findRouteByAnyId(parentId);
      safety += 1;
    }

    return hierarchyNames.join(' > ');
  };

  const matchesRouteSearch = (route: Route, search: string): boolean => {
    const normalizedSearch = String(search || '').trim().toLowerCase();
    if (!normalizedSearch) return true;

    const searchableText = [
      getRouteHierarchyLabel(route),
      route.name,
      route.path,
      route.component,
      getComponentLabel(route.component),
      route.layout,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchableText.includes(normalizedSearch);
  };

  return { resolveTableParentId, findRouteByAnyId, getRouteNameById, getRouteHierarchyLabel, matchesRouteSearch };
}
