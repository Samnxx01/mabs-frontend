import { type Route, type AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import { GestionRutasToolbarPolicy } from '../gestionRutasTipos';

type Contexto = {
  accessTypes: AccessTypeOption[];
  routesActorTipo: string;
  toolbarPolicy: GestionRutasToolbarPolicy | null;
  isVisibilityConfigurableRoute: (route: Route) => boolean;
};

/** Tipos de acceso de una ruta y lo que el actor puede hacer con ella. */
export function crearPermisosRuta({ accessTypes, routesActorTipo, toolbarPolicy, isVisibilityConfigurableRoute }: Contexto) {
  const resolveAccessTypeIds = (route: Route, catalog: AccessTypeOption[] = accessTypes): string[] => {
    const raw = (route as any)?.accessType;
    let ids: string[] = [];
    if (Array.isArray(raw)) {
      ids = raw.map((item) => normalizeMongoId(item)).filter(Boolean);
    } else if (typeof raw === 'string') {
      ids = [String(raw).trim()].filter(Boolean);
    } else if (raw) {
      ids = [normalizeMongoId(raw)].filter(Boolean);
    }

    if (ids.length > 0) return [...new Set(ids)];

    const layoutNorm = String(route?.layout || '')
      .replace(/\//g, '')
      .trim()
      .toUpperCase();
    if (!layoutNorm || !catalog.length) return [];

    const matched = catalog
      .filter((item) => {
        const candidates = [
          String(item?.layout || '').replace(/\//g, '').trim().toUpperCase(),
          String(item?.accessType || '').trim().toUpperCase(),
        ].filter(Boolean);
        return candidates.some((c) => c === layoutNorm || layoutNorm.includes(c) || c.includes(layoutNorm));
      })
      .map((item) => normalizeMongoId(item))
      .filter(Boolean);

    return [...new Set(matched)];
  };

  const getAccessTypeCodesByIds = (ids: string[] = [], catalog: AccessTypeOption[] = accessTypes): string[] => {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    return [...new Set(
      ids
        .map((id) => {
          const normalized = String(id || '').trim();
          const found = catalog.find((a) => normalizeMongoId(a) === normalized);
          return String(found?.accessType || '').trim().toUpperCase();
        })
        .filter(Boolean),
    )];
  };

  const getAccessTypeCodesFromRoute = (route: Route): string[] => {
    const raw = (route as any)?.accessType;
    if (Array.isArray(raw) && raw.length > 0) {
      const fromPopulated = raw
        .map((item: any) => {
          if (typeof item === 'string') {
            const found = accessTypes.find((a) => normalizeMongoId(a) === String(item).trim());
            return String(found?.accessType || item).trim().toUpperCase();
          }
          return String(item?.accessType || '').trim().toUpperCase();
        })
        .filter(Boolean);
      if (fromPopulated.length > 0) return [...new Set(fromPopulated)];
    }
    return getAccessTypeCodesByIds(resolveAccessTypeIds(route));
  };

  const isPublicAccessRoute = (route: Route): boolean =>
    getAccessTypeCodesFromRoute(route).includes('PUBLIC');

  const isPrivateAccessRoute = (route: Route): boolean =>
    getAccessTypeCodesFromRoute(route).includes('PRIVATE');

  const isHybridAccessRoute = (route: Route): boolean =>
    isPublicAccessRoute(route) && isPrivateAccessRoute(route);

  const resolveAccessTypeIdByCode = (code: string): string => {
    const expected = String(code || '').trim().toUpperCase();
    const found = accessTypes.find((item) =>
      String(item?.accessType || '').trim().toUpperCase() === expected
      && item?.estadoAcces !== false
    );
    return found ? normalizeMongoId(found) : '';
  };

  const resolveHybridAccessTypeIdsForRoute = (route: Route, requiredCode: 'PUBLIC' | 'PRIVATE'): string[] => {
    const currentIds = resolveAccessTypeIds(route).filter(Boolean);
    const currentCodes = getAccessTypeCodesByIds(currentIds);
    const nextIds = [...currentIds];
    if (!currentCodes.includes(requiredCode)) {
      const requiredId = resolveAccessTypeIdByCode(requiredCode);
      if (requiredId) nextIds.push(requiredId);
    }
    return [...new Set(nextIds)];
  };

  const resolveCanManageBaja = (route: Route): boolean => {
    if (toolbarPolicy && toolbarPolicy.canDelete === false) return false;
    const raw = (route as any)?.puedeGestionarBaja;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }

    const action = String((route as any)?.accionBajaPermitida || '').trim().toUpperCase();
    if (action === 'ELIMINAR' || action === 'DESACTIVAR') return true;

    const actorTipo = String(routesActorTipo || '').trim().toUpperCase();
    if (actorTipo === 'SUPERADMIN' || actorTipo === 'GLOBAL') return true;
    return false;
  };

  const resolveCanEditRoute = (route: Route): boolean => {
    if (toolbarPolicy && toolbarPolicy.canEdit === false) return false;
    const raw = (route as any)?.puedeEditar;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }

    return String(routesActorTipo || '').trim().toUpperCase() !== 'CORPORATIVO';
  };

  const resolveCanToggleRouteStatus = (route: Route): boolean => {
    const raw = (route as any)?.puedeCambiarEstado;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }

    return String(routesActorTipo || '').trim().toUpperCase() !== 'CORPORATIVO';
  };

  const resolveCanTogglePublicStatus = (route: Route): boolean => {
    if (!resolveCanEditRoute(route)) return false;
    if (!isVisibilityConfigurableRoute(route)) return false;
    if (route.mostrarEnNavbarPublico === true) return true;
    if (!isPublicAccessRoute(route) && !resolveAccessTypeIdByCode('PUBLIC')) return false;
    return true;
  };

  const resolveCanTogglePrivateStatus = (route: Route): boolean => {
    if (!resolveCanEditRoute(route)) return false;
    if (!isVisibilityConfigurableRoute(route)) return false;
    if (route.mostrarEnSidebar === true) return true;
    if (!isPrivateAccessRoute(route) && !resolveAccessTypeIdByCode('PRIVATE')) return false;
    return true;
  };

  return {
    resolveAccessTypeIds,
    getAccessTypeCodesByIds,
    getAccessTypeCodesFromRoute,
    isPublicAccessRoute,
    isPrivateAccessRoute,
    isHybridAccessRoute,
    resolveHybridAccessTypeIdsForRoute,
    resolveCanManageBaja,
    resolveCanEditRoute,
    resolveCanToggleRouteStatus,
    resolveCanTogglePublicStatus,
    resolveCanTogglePrivateStatus,
  };
}
