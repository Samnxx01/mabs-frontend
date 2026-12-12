/** Aviso «sin permiso por herencia» sobre la URL admin actual. */
import { getAuthToken } from '@/app/services/sesionService';
import { normalizeRoutePath } from '../routePathNormalizer';
import { buildAllowedRouteLookup } from './arbolAdmin';
import { fetchAllSecurityRoutes } from './catalogoSeguridad';
import { isAdminLayout, securityRouteRowAllowedByLookup, securityRouteRowMatchesNormalizedPath } from './clasificacionRutas';
import { resolveAdminActorTipoFromToken } from './contextoActorRutas';
import { getHerenciaAdminPermitida, mustEnforceHerenciaForSidebarActor } from './herenciaAdmin';

/**
 * Indica si debe mostrarse aviso de “sin permiso por herencia” en la URL admin actual.
 * Cruza catálogo de rutas de seguridad con vistas heredadas, igual que el filtro del sidebar
 * (sin el rescate de catálogo completo de `getAuthorizedRoutes`).
 */
export const shouldShowAdminHerenciaSinPermisoAlert = async (pathname: string): Promise<boolean> => {
    try {
        if (typeof window === 'undefined') return false;
        const token = getAuthToken();
        if (!token) return false;

        const currentNorm = normalizeRoutePath(pathname);
        if (!currentNorm.startsWith('/admin')) return false;

        const [securityResult, herencia] = await Promise.all([
            fetchAllSecurityRoutes(true),
            getHerenciaAdminPermitida(),
        ]);

        const actorTipo = resolveAdminActorTipoFromToken();
        const enforce = await mustEnforceHerenciaForSidebarActor(actorTipo, herencia.tieneAsignacion);
        if (!enforce) {
            return false;
        }

        if (!securityResult?.success || !Array.isArray(securityResult.data)) {
            return false;
        }

        const adminSource = securityResult.data.filter((r) => r.estadoRuta && isAdminLayout(r.layout));
        const matching = adminSource.filter((r) => securityRouteRowMatchesNormalizedPath(r, currentNorm));
        if (matching.length === 0) {
            return false;
        }

        const hasHerenciaResuelta =
            herencia.idsPermitidos.size > 0 || herencia.pathsPermitidos.size > 0;
        /**
         * Si la API no devolvió vistas heredadas, no bloquear la pantalla: `getAuthorizedRoutes`
         * ya aplica el mismo rescate de catálogo admin (evita 404 + overlay rojo por desalineación de ids).
         */
        if (!hasHerenciaResuelta && !herencia.tieneAsignacion) {
            return false;
        }

        const securityLookup = buildAllowedRouteLookup(securityResult.data);

        const anyAllowed = matching.some(
            (r) =>
                securityRouteRowAllowedByLookup(r, securityLookup) &&
                securityRouteRowAllowedByLookup(r, {
                    ids: herencia.idsPermitidos,
                    paths: herencia.pathsPermitidos,
                }),
        );

        const rechazado = !anyAllowed;
        return rechazado;
    } catch (error) {
        return false;
    }
};
