/** Ítems del navbar horizontal y del footer a partir del catálogo público. */
import { normalizeRoutePath } from '../routePathNormalizer';
import { fetchMergedSecurityRouteCatalog } from './catalogoSeguridad';
import { resolveRouteAccessTypeCodes } from './clasificacionRutas';
import { compareGuestPublicNavbar } from './ordenNavbarPublico';
import type { FooterNavItem, PublicNavItem, RouteCatalogRow } from './rutasTipos';

/**
 * Rutas del navbar horizontal (público y privado usan la misma lógica de catálogo público).
 */
export const getNavbarNavigationRoutes = async (_isAuthenticated: boolean = false): Promise<PublicNavItem[]> =>
    getPublicNavigationRoutes();

const isRouteVisibleInPublicNavbar = (route: RouteCatalogRow): boolean => {
    if (!route.estadoRuta) return false;

    const accessTypes = resolveRouteAccessTypeCodes(route);
    if (accessTypes.length === 0) return false;

    const hasPublic = accessTypes.includes('PUBLIC');
    const hasPrivate =
        accessTypes.includes('PRIVATE') ||
        accessTypes.includes('AUTH') ||
        accessTypes.includes('ADMIN');
    const isHybrid = hasPublic && hasPrivate;

    if (!hasPublic || route.mostrarEnNavbarPublico !== true) return false;
    if (route.mostrarEnSidebar === true && !isHybrid) return false;
    return true;
};

/** Rutas públicas visibles en el navbar, en su orden canónico; `[]` ante error. */
export const getPublicNavigationRoutes = async (): Promise<PublicNavItem[]> => {
    try {
        const catalogRows = await fetchMergedSecurityRouteCatalog(false);

        if (!catalogRows.length) {
            return [];
        }

        return catalogRows
            .filter(isRouteVisibleInPublicNavbar)
            .sort(compareGuestPublicNavbar)
            .map((route) => ({
                path: normalizeRoutePath(route.path),
                label: route.name,
                order: route.order ?? 0,
            }));
    } catch (error) {
        console.error("Error al obtener rutas de navegacion publica:", error);
        return [];
    }
};

/** Las rutas del navbar sin la home, para el footer; `[]` ante error. */
export const getFooterPublicRoutes = async (): Promise<FooterNavItem[]> => {
    try {
        const items = await getPublicNavigationRoutes();
        return items
            .filter((item) => normalizeRoutePath(item.path) !== '/')
            .map((item) => ({
                path: item.path,
                label: item.label,
                order: item.order ?? 0,
            }));
    } catch (error) {
        console.error("Error al obtener rutas para footer:", error);
        return [];
    }
};
