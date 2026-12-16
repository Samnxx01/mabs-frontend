/** Catálogo de rutas de seguridad: consulta admin/pública con caché corta y proyección para las pantallas. */
import { apiFetch, apiFetchPublic, resolveSeguridadRutasFetchOptions } from '../api';
import { getAuthToken } from '@/app/services/sesionService';
import { normalizeRoutePath } from '../routePathNormalizer';
import { mergeRouteCatalogRows } from './clasificacionRutas';
import type { RouteCatalogItem, RouteCatalogRow, RouteResponse } from './rutasTipos';

const SECURITY_ROUTES_CACHE_TTL_MS = 30_000;
/** Vigencia de un resultado vacío o denegado del catálogo admin. */
const SECURITY_ROUTES_NEGATIVE_TTL_MS = 10_000;
const _securityRoutesCacheByAuth = new Map<
    boolean,
    { promise: Promise<RouteResponse | null>; at: number; pending: boolean }
>();

const _fetchAllSecurityRoutesRaw = async (useAuth: boolean): Promise<RouteResponse | null> => {
    try {
        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
        const hasToken = Boolean(getAuthToken());
        // Sin JWT el backend rechaza listarRutas/admin; no usar ruta híbrida guardada como excusa.
        const useAdminEndpoint = hasToken && useAuth;
        const endpoint = useAdminEndpoint
            ? `${API_BASE_URL}/seguridad/rutas/listarRutas/admin`
            : `${API_BASE_URL}/seguridad/rutas/listarRutas/public`;

        const authOpts = resolveSeguridadRutasFetchOptions();

        const result: RouteResponse = useAdminEndpoint
            ? await apiFetch(endpoint, {
                method: "GET",
                ...authOpts,
            })
            : await apiFetchPublic(endpoint, {
                method: "GET"
            });
        return result;
    } catch (error) {
        console.error("Error al obtener rutas de seguridad:", error);
        // Afiliado/invitado sin acceso al catálogo admin: no hay pantallas privadas que cargar, pero el sitio
        // público debe seguir renderizando (si no, el home queda en blanco).
        const mensaje = error instanceof Error ? error.message : String(error);
        if (/\[403\]/.test(mensaje) && /marco de permisos afiliado|pendientes de sincronizacion/i.test(mensaje)) {
            try {
                return await apiFetchPublic(`${import.meta.env.VITE_API_BASE_URL ?? "/api"}/seguridad/rutas/listarRutas/public`, {
                    method: "GET",
                }) as RouteResponse;
            } catch (errorPublico) {
                console.error("Error al obtener rutas públicas de respaldo:", errorPublico);
            }
        }
        return null;
    }
};

/** Catálogo admin/público con deduplicación de peticiones concurrentes (TTL 30s). */
export const fetchAllSecurityRoutes = async (useAuth: boolean): Promise<RouteResponse | null> => {
    const now = Date.now();
    const cached = _securityRoutesCacheByAuth.get(useAuth);
    if (cached && (cached.pending || now - cached.at < SECURITY_ROUTES_CACHE_TTL_MS)) {
        return cached.promise;
    }

    const promise = _fetchAllSecurityRoutesRaw(useAuth).then((result) => {
        // El TTL empieza al recibir el resultado; una consulta lenta sigue siendo única.
        const actual = _securityRoutesCacheByAuth.get(useAuth);
        if (actual?.promise === promise) {
            actual.pending = false;
            actual.at = Date.now();
        }
        if (useAuth && (!Array.isArray(result?.data) || result.data.length === 0)) {
            // Un 403 o un catálogo vacío no se reintenta en cada llamada (el servidor tarda ~1 s en negarlo y varios
            // componentes lo piden a la vez): se recuerda poco tiempo y luego se vuelve a consultar.
            const entrada = _securityRoutesCacheByAuth.get(useAuth);
            if (entrada?.promise === promise) {
                entrada.at = Date.now() - (SECURITY_ROUTES_CACHE_TTL_MS - SECURITY_ROUTES_NEGATIVE_TTL_MS);
            }
        }
        return result;
    }).catch((err) => {
        if (_securityRoutesCacheByAuth.get(useAuth)?.promise === promise) {
            _securityRoutesCacheByAuth.delete(useAuth);
        }
        throw err;
    });

    _securityRoutesCacheByAuth.set(useAuth, { promise, at: now, pending: true });
    return promise;
};

/** Rutas activas del catálogo, normalizadas para el router y las pantallas de parametrización. */
export const getRouteCatalog = async (): Promise<RouteCatalogItem[]> => {
    try {
        const result = await fetchAllSecurityRoutes(true);

        if (!result?.success || !result?.data) {
            return [];
        }

        return result.data
            .filter((r) => r.estadoRuta)
            .map((r) => ({
                iud: String(r.iud || r._id || ''),
                path: normalizeRoutePath(r.path),
                layout: r.layout.replace("/", "").trim(),
                component: String(r.component || '').replace(/\.(jsx|tsx|js|ts)$/i, ""),
                name: r.name,
                icon: r.icon ?? null,
                tipoNodo: r.tipoNodo ?? null,
                tipoNodoId: r.tipoNodoId ?? null,
                accessType: Array.isArray(r.accessType) ? r.accessType : (r.accessType ? [r.accessType] : []),
                mostrarEnNavbarPublico: r.mostrarEnNavbarPublico === true,
                mostrarEnSidebar: r.mostrarEnSidebar === true,
                mostrarEnMenuUsuario: r.mostrarEnMenuUsuario === true,
                tiquetaNavb: String(r.tiquetaNavb || '').trim() || null,
                menuUsuarioLabel: String(r.menuUsuarioLabel || '').trim() || null,
                menuUsuarioOrder: Number(r.menuUsuarioOrder ?? 0),
                formulariosConfig: r.formulariosConfig
                    ? {
                        habilitado: r.formulariosConfig.habilitado === true,
                        modoAsignacion: r.formulariosConfig.modoAsignacion ?? 'NINGUNO',
                        soloDios: r.formulariosConfig.soloDios === true,
                    }
                    : undefined,
            }));
    } catch (error) {
        console.error("Error al obtener catalogo de rutas:", error);
        return [];
    }
};

/** Catálogo público y, con sesión, mezclado con el admin (una fila por path). */
export const fetchMergedSecurityRouteCatalog = async (useAuth: boolean): Promise<RouteCatalogRow[]> => {
    if (!useAuth) {
        const publicResult = await fetchAllSecurityRoutes(false);
        return publicResult?.data ?? [];
    }
    const [adminResult, publicResult] = await Promise.all([
        fetchAllSecurityRoutes(true),
        fetchAllSecurityRoutes(false),
    ]);
    return mergeRouteCatalogRows(adminResult?.data, publicResult?.data);
};

/** Descarta el catálogo cacheado (cambio de rutas o de sesión). */
export const reiniciarCacheCatalogoSeguridad = (): void => {
    _securityRoutesCacheByAuth.clear();
};
