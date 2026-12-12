/** Destinos de los atajos del usuario (panel, perfil, membresía) y home del panel. */
import { normalizeRoutePath, toRelativeRoutePath } from '../routePathNormalizer';
import { findFirstAuthorizedAdminPath } from './arbolAdmin';
import { getRouteCatalog } from './catalogoSeguridad';
import { isAdminLayout } from './clasificacionRutas';
import { readCachedPrivateHomeRoute, writeCachedPrivateHomeRoute } from './homePrivadoCache';
import { getAdminSidebarTreeWithContext } from './sidebarAdmin';
import type { RouteCatalogItem, UserShortcutRoutes } from './rutasTipos';

const normalizeText = (value: string): string =>
    String(value || '').trim().toLowerCase();

const toAppRoutePath = (route: RouteCatalogItem): string => {
    const normalizedPath = normalizeRoutePath(route.path);
    if (isAdminLayout(route.layout)) {
        return normalizedPath.startsWith('/admin')
            ? normalizedPath
            : `/admin/${toRelativeRoutePath(normalizedPath)}`;
    }
    return normalizedPath;
};

const findCatalogRoute = (
    catalog: RouteCatalogItem[],
    options: {
        paths?: string[];
        components?: string[];
        names?: string[];
    }
): RouteCatalogItem | undefined => {
    const expectedPaths = new Set((options.paths || []).map((value) => normalizeRoutePath(value)));
    const expectedComponents = new Set((options.components || []).map(normalizeText));
    const expectedNames = new Set((options.names || []).map(normalizeText));

    return catalog.find((route) => {
        const routePath = normalizeRoutePath(route.path);
        const routeComponent = normalizeText(route.component);
        const routeName = normalizeText(route.name);

        return expectedPaths.has(routePath)
            || expectedComponents.has(routeComponent)
            || expectedNames.has(routeName);
    });
};

/** Resuelve los atajos desde el menú y el catálogo; ante error usa valores por defecto. */
export const getUserShortcutRoutes = async (): Promise<UserShortcutRoutes> => {
    try {
        const [{ tree }, catalog] = await Promise.all([
            getAdminSidebarTreeWithContext(),
            getRouteCatalog(),
        ]);
        const firstAdminPath = findFirstAuthorizedAdminPath(tree);

        const adminByMenu = catalog.find((route) => route.mostrarEnMenuUsuario && route.tiquetaNavb === 'PANEL_ADMIN');
        const perfilByMenu = catalog.find((route) => route.mostrarEnMenuUsuario && route.tiquetaNavb === 'MI_PERFIL');
        const membresiaByMenu = catalog.find((route) => route.mostrarEnMenuUsuario && route.tiquetaNavb === 'MI_MEMBRESIA');

        const adminRoute = adminByMenu || catalog.find((route) => isAdminLayout(route.layout));

        const perfilRoute = perfilByMenu || findCatalogRoute(catalog, {
            paths: ['/perfil', '/mi-perfil', '/perfil/usuario'],
            components: ['Perfil', 'ConfiguracionPerfil'],
            names: ['Perfil', 'Mi Perfil'],
        });

        const membresiaRoute = membresiaByMenu || findCatalogRoute(catalog, {
            paths: ['/membresia/dashboard', '/mi-membresia'],
            components: ['MembershipDashboard'],
            names: ['Mi Membresía', 'Mi Membresia', 'Membresía', 'Membresia'],
        });

        const resolvedAdmin = firstAdminPath || (adminRoute ? toAppRoutePath(adminRoute) : '') || readCachedPrivateHomeRoute() || '';
        writeCachedPrivateHomeRoute(resolvedAdmin);

        return {
            admin: resolvedAdmin,
            perfil: perfilRoute ? toAppRoutePath(perfilRoute) : '/perfil',
            membresia: membresiaRoute ? toAppRoutePath(membresiaRoute) : '/membresia/dashboard',
        };
    } catch (error) {
        console.error('Error al resolver shortcuts de usuario:', error);
        const cachedAdmin = readCachedPrivateHomeRoute() || '';
        return {
            admin: cachedAdmin,
            perfil: '/perfil',
            membresia: '/membresia/dashboard',
        };
    }
};

/** Home privado: el atajo de panel o, si no se resuelve, el recordado. */
export const getPrivateHomeRoute = async (): Promise<string> => {
    try {
        const shortcuts = await getUserShortcutRoutes();
        if (shortcuts.admin?.trim()) {
            writeCachedPrivateHomeRoute(shortcuts.admin);
            return shortcuts.admin;
        }
        const cached = readCachedPrivateHomeRoute();
        return cached || "";
    } catch (_error) {
        const cached = readCachedPrivateHomeRoute();
        return cached || "";
    }
};

/**
 * Retorna la ruta home del panel admin si el catálogo del usuario incluye
 * al menos una ruta con layout admin; de lo contrario retorna null.
 * No depende de roles hardcodeados: la decisión la toma el backend según el JWT.
 */
export const getAdminHomeRoute = async (): Promise<string | null> => {
    try {
        const { tree } = await getAdminSidebarTreeWithContext();
        const treeHome = findFirstAuthorizedAdminPath(tree);
        if (treeHome) {
            writeCachedPrivateHomeRoute(treeHome);
            return treeHome;
        }

        const catalog = await getRouteCatalog();
        if (!catalog.length) return null;

        const adminEntry =
            catalog.find((r) => r.mostrarEnMenuUsuario && r.tiquetaNavb === 'PANEL_ADMIN') ||
            catalog.find((r) => isAdminLayout(r.layout));

        const resolved = adminEntry ? toAppRoutePath(adminEntry) : null;
        writeCachedPrivateHomeRoute(resolved);
        return resolved;
    } catch {
        return null;
    }
};
