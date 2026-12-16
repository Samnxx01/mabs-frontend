/** Menú del panel admin: árbol por contexto (con caché), árbol de respaldo y lista plana. */
import { apiFetch } from '../api';
import { getAuthToken } from '@/app/services/sesionService';
import { resolverTipoNodoMenu } from '@/app/utils/tipoNodoMenu';
import { normalizeRoutePath } from '../routePathNormalizer';
import { buildAllowedRouteLookup, filterRootsByActorTipo, filterTreeByAllowedRoutes, mapTreeNodes } from './arbolAdmin';
import { fetchAllSecurityRoutes } from './catalogoSeguridad';
import { isAdminLayout, normalizeAdminRouteComponent } from './clasificacionRutas';
import { herenciaTenantCancelada, resolveAdminActorTipoFromToken, resolveEffectiveAdminActorTipo, resolveSidebarSourceCollection } from './contextoActorRutas';
import {
    debeAplicarFiltroHerenciaSuperAdmin,
    fetchSaPuedeBypassHerencia,
    filterAdminRoutesByHerenciaConRescate,
    filterTreeByHerenciaConRescate,
    getHerenciaAdminPermitida,
} from './herenciaAdmin';
import type { AdminActorTipo, AdminNavItem, AdminNavTreeItem, AdminSidebarTreeContext } from './rutasTipos';

/** Lista plana de rutas admin autorizadas, ordenada; `[]` sin sesión o ante error. */
export const getAdminSidebarRoutes = async (): Promise<AdminNavItem[]> => {
    try {
        const token = getAuthToken();
        if (!token) return [];
        const actorTipo = resolveAdminActorTipoFromToken();

        const [result, herencia] = await Promise.all([
            fetchAllSecurityRoutes(true),
            getHerenciaAdminPermitida()
        ]);

        if (!result?.success || !Array.isArray(result?.data)) return [];

        const adminSource = result.data.filter((r) => r.estadoRuta && isAdminLayout(r.layout));
        const aplicarHerencia = await debeAplicarFiltroHerenciaSuperAdmin(actorTipo, herencia.tieneAsignacion);
        const isSuperadmin = actorTipo === 'SUPERADMIN';
        const filtrarPorHerencia = aplicarHerencia;
        const resultado = filtrarPorHerencia
            ? filterAdminRoutesByHerenciaConRescate(adminSource, herencia, true, 'getAdminSidebarRoutes')
            : isSuperadmin
                ? adminSource
                : [];

        return resultado
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
            .map((r) => ({
                path: normalizeRoutePath(r.path),
                label: r.name,
                component: normalizeAdminRouteComponent(r.component, r.path),
                order: r.order ?? 0
            }));
    } catch (error) {
        console.error("Error al obtener menu Admin por herencia:", error);
        return [];
    }
};

/** Árbol del sidebar admin (sin el contexto). */
export const getAdminSidebarTree = async (): Promise<AdminNavTreeItem[]> => {
    const context = await getAdminSidebarTreeWithContext();
    return context.tree;
};

/** Árbol construido desde el catálogo (por `padreId`) cuando el endpoint de árbol no entrega nada. */
export const getAdminSidebarFallbackTree = async (actorTipo: AdminActorTipo): Promise<AdminNavTreeItem[]> => {
    try {
        const token = getAuthToken();
        if (!token) return [];
        const effectiveActorTipo = resolveEffectiveAdminActorTipo(actorTipo);

        const [result, herencia] = await Promise.all([
            fetchAllSecurityRoutes(true),
            getHerenciaAdminPermitida()
        ]);

        if (!result?.success || !Array.isArray(result?.data)) return [];

        const adminSource = result.data.filter((r) =>
            r.estadoRuta &&
            isAdminLayout(r.layout) &&
            r.mostrarEnSidebar !== false
        );

        const aplicarHerencia = await debeAplicarFiltroHerenciaSuperAdmin(effectiveActorTipo, herencia.tieneAsignacion);
        const isSuperAdminEff = effectiveActorTipo === 'SUPERADMIN';
        const filtrarPorHerencia = aplicarHerencia;
        const visibles = filtrarPorHerencia
            ? filterAdminRoutesByHerenciaConRescate(adminSource, herencia, true, 'getAdminSidebarFallbackTree')
            : isSuperAdminEff
                ? adminSource
                : [];

        if (!visibles.length) return [];

        const nodesById = new Map<string, AdminNavTreeItem>();
        visibles.forEach((route) => {
            const id = String(route._id || route.iud || '').trim();
            if (!id) return;
            nodesById.set(id, {
                id,
                path: normalizeRoutePath(route.path),
                label: String(route.name || '').trim(),
                component: String(route.component || '').replace(/\.(jsx|tsx|js|ts)$/i, ''),
                order: Number(route.order ?? 0),
                tipoNodo: String(route.tipoNodo || 'FORMULARIO').toUpperCase(),
                tipoNodoCodigo: resolverTipoNodoMenu(route.tipoNodoId, route.tipoNodo) || 'FORMULARIO',
                children: []
            });
        });

        const roots: AdminNavTreeItem[] = [];
        visibles.forEach((route) => {
            const id = String(route._id || route.iud || '').trim();
            const currentNode = nodesById.get(id);
            if (!currentNode) return;

            const parentRaw = route.padreId;
            const parentId = typeof parentRaw === 'string'
                ? String(parentRaw).trim()
                : String(parentRaw?._id || parentRaw?.iud || '').trim();

            if (parentId && nodesById.has(parentId)) {
                nodesById.get(parentId)?.children.push(currentNode);
            } else if (parentId && effectiveActorTipo === 'SUPERADMIN') {
                roots.push(currentNode);
            } else if (!parentId) {
                roots.push(currentNode);
            }
        });

        const sortTree = (items: AdminNavTreeItem[]): void => {
            items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            items.forEach((item) => sortTree(item.children || []));
        };
        sortTree(roots);

        return filterRootsByActorTipo(roots, effectiveActorTipo);
    } catch (error) {
        console.error("Error al construir arbol fallback admin dinamico:", error);
        return [];
    }
};

// ─── Caché singleton del árbol del sidebar ───────────────────────────────────
// Todas las llamadas concurrentes comparten el mismo Promise en vuelo.
// TTL de 30s: suficiente para deduplicar la carga inicial, corto para no
// bloquear cambios hechos desde el panel de gestión de rutas.
// Los errores NO se cachean: si el fetch falla, la próxima llamada reintenta.
const SIDEBAR_CACHE_TTL_MS = 30_000;
let _sidebarCache: { promise: Promise<AdminSidebarTreeContext>; at: number; pending: boolean } | null = null;

const _fetchSidebarTreeWithContext = async (): Promise<AdminSidebarTreeContext> => {
    try {
        const token = getAuthToken();
        if (!token) return { actorTipo: 'UNKNOWN', sourceCollection: null, tree: [] };
        const actorTipoJwt = resolveAdminActorTipoFromToken();

        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
        const [treeResult, securityRoutesResult] = await Promise.all([
            apiFetch(`${API_BASE_URL}/seguridad/rutas/listarRutas/arbol/admin`, {
                method: 'GET',
                useAuth: true,
                logoutOn401: true
            }),
            fetchAllSecurityRoutes(true)
        ]);

        if (treeResult?.success && Array.isArray(treeResult?.data)) {
            const actorTipoBackend = String(treeResult?.actorTipo || '').trim().toUpperCase() as AdminActorTipo;
            const actorTipo = actorTipoJwt === 'UNKNOWN' ? resolveEffectiveAdminActorTipo(actorTipoBackend) : actorTipoJwt;
            const sourceCollection = resolveSidebarSourceCollection(actorTipo);
            const securityLookup = buildAllowedRouteLookup(securityRoutesResult?.data);
            const rawMapped = mapTreeNodes(treeResult.data);
            let filteredTree = filterRootsByActorTipo(rawMapped, actorTipo);

            if (actorTipo === 'SUPERADMIN') {
                filteredTree = filterTreeByAllowedRoutes(filteredTree, securityLookup.ids, securityLookup.paths);
                const [puedeBypassSa, herenciaSa] = await Promise.all([
                    fetchSaPuedeBypassHerencia(),
                    getHerenciaAdminPermitida(),
                ]);
                // Con bypass de herencia (true) el arbol no se acota por vistas heredadas.
                if (herenciaTenantCancelada() || puedeBypassSa === false || (puedeBypassSa !== true && herenciaSa.tieneAsignacion)) {
                    filteredTree = filterTreeByHerenciaConRescate(
                        filteredTree,
                        herenciaSa,
                        'getAdminSidebarTree'
                    );
                }
            }

            if (actorTipo === 'GLOBAL' || actorTipo === 'CORPORATIVO' || actorTipo === 'CLIENTE') {
                const herencia = await getHerenciaAdminPermitida();
                filteredTree = filterTreeByHerenciaConRescate(filteredTree, herencia, 'getAdminSidebarTree');
                filteredTree = filterTreeByAllowedRoutes(filteredTree, securityLookup.ids, securityLookup.paths);
            }

            return { actorTipo, sourceCollection, tree: filteredTree };
        }
        const actorTipo = actorTipoJwt;
        return { actorTipo, sourceCollection: resolveSidebarSourceCollection(actorTipo), tree: [] };
    } catch (error) {
        console.error('Error al obtener arbol admin por contexto:', error);
        const actorTipo = resolveAdminActorTipoFromToken();
        return { actorTipo, sourceCollection: resolveSidebarSourceCollection(actorTipo), tree: [] };
    }
};

/** Árbol del sidebar y actor, compartido entre llamadas concurrentes durante el TTL. */
export const getAdminSidebarTreeWithContext = async (): Promise<AdminSidebarTreeContext> => {
    const now = Date.now();
    if (_sidebarCache && (_sidebarCache.pending || now - _sidebarCache.at < SIDEBAR_CACHE_TTL_MS)) {
        return _sidebarCache.promise;
    }
    // La latencia de red no consume el TTL ni permite duplicar solicitudes aún pendientes.
    const promise = _fetchSidebarTreeWithContext().then((result) => {
        if (_sidebarCache?.promise === promise) {
            _sidebarCache.pending = false;
            _sidebarCache.at = Date.now();
        }
        return result;
    }).catch((err) => {
        // Una respuesta antigua no debe borrar la entrada creada tras una invalidación.
        if (_sidebarCache?.promise === promise) _sidebarCache = null;
        throw err;
    });
    _sidebarCache = { promise, at: now, pending: true };
    return promise;
};

/** Descarta el árbol cacheado. */
export const reiniciarCacheSidebar = (): void => {
    _sidebarCache = null;
};
