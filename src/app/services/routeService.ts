/**
 * Fachada del dominio de rutas (navegación y menús). La implementación vive en `./rutas/*`, un módulo por
 * responsabilidad; aquí se conservan los exports públicos y la invalidación coordinada de cachés.
 * Los reexports son nominales a propósito: el generador del manifiesto de endpoints no sigue `export *`.
 */
import { clearHybridSpaPath } from './api';
import { invalidateSplashLogoCache } from './splashLogoService';
import { invalidateResolvedMenuTagsCache } from './menuTagsRequest';
import { reiniciarCacheCatalogoSeguridad } from './rutas/catalogoSeguridad';
import { reiniciarCacheBypassHerencia, reiniciarCacheHerenciaAdmin } from './rutas/herenciaAdmin';
import { PRIVATE_HOME_ROUTE_CACHE_KEY } from './rutas/homePrivadoCache';
import { reiniciarCacheSidebar } from './rutas/sidebarAdmin';

export type {
    AdminActorTipo,
    AdminNavItem,
    AdminNavTreeItem,
    AdminRouteConfig,
    AdminSidebarTreeContext,
    FooterNavItem,
    MenuUsuarioItem,
    PublicNavItem,
    RouteCatalogItem,
    UserShortcutRoutes,
} from './rutas/rutasTipos';
export { readCachedPrivateHomeRoute } from './rutas/homePrivadoCache';
export { getHerenciaAdminPermitida } from './rutas/herenciaAdmin';
export { fetchAllSecurityRoutes, getRouteCatalog } from './rutas/catalogoSeguridad';
export { shouldShowAdminHerenciaSinPermisoAlert } from './rutas/avisoHerenciaAdmin';
export { normalizeAdminRouteComponent, resolvePrivateStandaloneRoutes, stripRouteComponentExtension } from './rutas/clasificacionRutas';
export { esUsuarioRolCorporativoAutenticado } from './rutas/contextoActorRutas';
export { getAuthorizedRoutes } from './rutas/rutasAutorizadas';
export { getFooterPublicRoutes, getNavbarNavigationRoutes, getPublicNavigationRoutes } from './rutas/navegacionPublica';
export { getAdminSidebarFallbackTree, getAdminSidebarRoutes, getAdminSidebarTree, getAdminSidebarTreeWithContext } from './rutas/sidebarAdmin';
export { getAdminHomeRoute, getPrivateHomeRoute, getUserShortcutRoutes } from './rutas/atajosUsuario';
export { getMenuUsuarioRoutes } from './rutas/menuUsuarioRutas';

/** Se llama al editar rutas o al cambiar permisos: la próxima lectura del menú vuelve a consultar. */
export const invalidateSidebarCache = (): void => {
    reiniciarCacheSidebar();
    reiniciarCacheCatalogoSeguridad();
    reiniciarCacheHerenciaAdmin();
};

// Limpia todos los caches de sesión al hacer logout.
// Llama esto antes de navegar a la ruta de logout para evitar que
// rutas stale del usuario anterior aparezcan en la siguiente sesión.
export const clearSessionCaches = (): void => {
    // Sin esto el menú del avatar vuelve a leer la respuesta cacheada (5 min) y el cambio en vivo no se ve.
    invalidateResolvedMenuTagsCache();
    if (typeof window !== 'undefined') {
        window.localStorage.removeItem(PRIVATE_HOME_ROUTE_CACHE_KEY);
    }
    clearHybridSpaPath();
    reiniciarCacheSidebar();
    reiniciarCacheCatalogoSeguridad();
    reiniciarCacheBypassHerencia();
    reiniciarCacheHerenciaAdmin();
    invalidateSplashLogoCache();
};
