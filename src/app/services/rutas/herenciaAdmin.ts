/**
 * Herencia de vistas del panel admin: consulta (con caché por versión de permisos), bypass del SuperAdmin raíz
 * y reglas que deciden cuándo y cómo acotar la navegación.
 */
import { apiFetch } from '../api';
import { getAuthToken } from '@/app/services/sesionService';
import { normalizeRoutePath, toRelativeRoutePath } from '../routePathNormalizer';
import { filterTreeByAllowedRoutes } from './arbolAdmin';
import { isAdminLayout } from './clasificacionRutas';
import { registrarDatoDiagnostico } from '@/app/router/redireccionDiagnostico';
import { herenciaTenantCancelada, resolveAdminActorTipoFromToken } from './contextoActorRutas';
import type { AdminActorTipo, AdminNavTreeItem, HerenciaAdminPermitida, HerenciaUsuarioResponse, RouteCatalogRow } from './rutasTipos';

let _herenciaAdminPermitidaPromise: Promise<HerenciaAdminPermitida> | null = null;

const fetchHerenciaAdminPermitida = async (): Promise<HerenciaAdminPermitida> => {
    try {
        const token = getAuthToken();
        if (!token) {
            return { idsPermitidos: new Set(), pathsPermitidos: new Set(), tieneAsignacion: false };
        }
        // El cliente afiliado no usa las herencias de administración: sus vistas salen de herenciaCliente (marco de
        // permisos afiliado) y el backend le rechaza esta consulta con 403. No se pide.
        if (resolveAdminActorTipoFromToken() === 'CLIENTE') {
            return { idsPermitidos: new Set(), pathsPermitidos: new Set(), tieneAsignacion: false };
        }

        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
        const result = await apiFetch(`${API_BASE_URL}/config/permisos/listar/usu/tenant/libres?soloMios=true&includeOrphans=true`, {
            method: "GET",
            useAuth: true
        }) as HerenciaUsuarioResponse | null;

        const idsPermitidos = new Set<string>();
        const pathsPermitidos = new Set<string>();

        const herencias = Array.isArray(result?.herencias) ? result.herencias : [];

        herencias.filter(Boolean).forEach((h) => {
            const vistas = Array.isArray(h?.vistas) ? h.vistas : [];
            vistas.forEach((vista) => {
                if (!vista) return;

                if (typeof vista === 'string' || typeof vista === 'number') {
                    const vistaId = String(vista).trim();
                    if (vistaId) idsPermitidos.add(vistaId);
                    return;
                }

                if (vista.estadoRuta === false) return;

                const layoutRaw = String(vista.layout || '').trim();
                if (layoutRaw && !isAdminLayout(layoutRaw)) return;

                const vistaId = String(vista.iud || vista._id || vista.id || "").trim();
                if (vistaId) idsPermitidos.add(vistaId);
                const vistaIdAlt = String(vista._id || "").trim();
                if (vistaIdAlt && vistaIdAlt !== vistaId) idsPermitidos.add(vistaIdAlt);

                const vistaPath = String(vista.path || "").trim();
                if (vistaPath) {
                    const norm = normalizeRoutePath(vistaPath);
                    pathsPermitidos.add(norm);
                    const rel = vistaPath.replace(/^\/admin\/?/i, '').trim();
                    if (rel) {
                        pathsPermitidos.add(normalizeRoutePath(`/${rel}`));
                        pathsPermitidos.add(normalizeRoutePath(`/admin/${rel}`));
                        // Propagar rutas padre para que los nodos contenedor sean navegables
                        // cuando algún hijo está en la herencia.
                        const segments = rel.split('/').filter(Boolean);
                        for (let i = 1; i < segments.length; i++) {
                            const parentRel = segments.slice(0, i).join('/');
                            pathsPermitidos.add(normalizeRoutePath(`/${parentRel}`));
                            pathsPermitidos.add(normalizeRoutePath(`/admin/${parentRel}`));
                        }
                    }
                }
            });
        });

        return { idsPermitidos, pathsPermitidos, tieneAsignacion: herencias.filter(Boolean).length > 0 };
    } catch (error) {
        console.error("Error al resolver herencias de vistas admin:", error);
        return { idsPermitidos: new Set(), pathsPermitidos: new Set(), tieneAsignacion: false };
    }
};

/**
 * Una única consulta por versión de permisos. Las llamadas concurrentes comparten
 * la misma promesa; el evento realtime invalida esta referencia antes de recargar.
 */
export const getHerenciaAdminPermitida = (): Promise<HerenciaAdminPermitida> => {
    if (_herenciaAdminPermitidaPromise) return _herenciaAdminPermitidaPromise;
    const task = fetchHerenciaAdminPermitida().catch((error) => {
        if (_herenciaAdminPermitidaPromise === task) _herenciaAdminPermitidaPromise = null;
        throw error;
    });
    _herenciaAdminPermitidaPromise = task;
    return task;
};

const SA_JERARQUIA_CORP_CACHE_TTL_MS = 60_000;

/** Cache corto del indicador de `/creacion/usu/tenant/global/bypass-herencia`. */
let _saPuedeBypassHerenciaCache: { at: number; value: boolean | null } | null = null;
let _saPuedeBypassHerenciaPending: Promise<boolean | null> | null = null;

/**
 * `true`: este SA es raíz de jerarquía (`codigoPadre = null` en su fila de tenantjerarquiacounters)
 * y puede saltarse la herencia de vistas, tenga o no corporativo propio asociado.
 * `false`: SA con padre en la jerarquía (rama) → debe respetar la herencia de vistas parametrizada.
 * `null`: no es SA o no se pudo resolver (fail-open: no se aplica el filtro).
 */
export const fetchSaPuedeBypassHerencia = async (): Promise<boolean | null> => {
    try {
        const token = getAuthToken();
        if (!token) {
            return null;
        }
        const actorTipo = resolveAdminActorTipoFromToken();
        if (actorTipo !== 'SUPERADMIN') {
            return null;
        }

        const now = Date.now();
        if (
            _saPuedeBypassHerenciaCache &&
            now - _saPuedeBypassHerenciaCache.at < SA_JERARQUIA_CORP_CACHE_TTL_MS
        ) {
            return _saPuedeBypassHerenciaCache.value;
        }

        // Varios consumidores consultan este permiso a la vez; compartir la lectura evita fan-out.
        if (_saPuedeBypassHerenciaPending) return _saPuedeBypassHerenciaPending;
        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
        // Endpoint liviano: antes se pedían todos los selects de creación solo para leer este booleano.
        const task = apiFetch(`${API_BASE_URL}/config/global/creacion/usu/tenant/global/bypass-herencia`, {
            method: 'GET',
            useAuth: true,
            logoutOn401: true,
        }).then((res: { data?: { saPuedeBypassHerencia?: boolean | null } } | null) => {
            const raw = res?.data?.saPuedeBypassHerencia;
            const value = typeof raw === 'boolean' ? raw : null;
            registrarDatoDiagnostico('saPuedeBypassHerencia', { valor: value, respuestaCruda: raw ?? null, hora: new Date().toISOString() });
            // No restaurar permisos anteriores si cambió la sesión durante la consulta.
            if (_saPuedeBypassHerenciaPending === task) {
                _saPuedeBypassHerenciaCache = { at: Date.now(), value };
            }
            return value;
        }).catch(() => null).finally(() => {
            if (_saPuedeBypassHerenciaPending === task) _saPuedeBypassHerenciaPending = null;
        });
        _saPuedeBypassHerenciaPending = task;
        return task;
    } catch {
        return null;
    }
};

/**
 * SuperAdmin con padre en su jerarquía (`saPuedeBypassHerencia === false`): siempre acotar el
 * menú admin por las vistas heredadas (`getHerenciaAdminPermitida`). Si aún no hay herencias
 * parametrizadas, el conjunto queda vacío → sin ítems (no se usa el catálogo completo).
 *
 * SuperAdmin raíz (`saPuedeBypassHerencia !== false`, incluye null sin resolver): no aplicar
 * este filtro (navegación según catálogo admin). Tener corporativo propio no le quita la raíz.
 *
 * GLOBAL/CORPORATIVO: se exige que la API devuelva al menos una herencia para activar el filtro.
 */
export const debeAplicarFiltroHerenciaSuperAdmin = async (
    actorTipo: AdminActorTipo,
    tieneHerenciasEnApi: boolean
): Promise<boolean> => {
    if (herenciaTenantCancelada()) return true;
    if (actorTipo === 'SUPERADMIN') {
        const puedeBypass = await fetchSaPuedeBypassHerencia();
        // El bypass parametrizado/raiz es autoritativo: tener herencias asignadas no lo anula
        // (mismo criterio que mustEnforceHerenciaForSidebarActor y que el backend).
        if (puedeBypass === true) return false;
        return tieneHerenciasEnApi || puedeBypass === false;
    }
    if (actorTipo === 'CLIENTE') return tieneHerenciasEnApi;
    if (!tieneHerenciasEnApi) return false;
    return true;
};

/** Alineado al sidebar admin: SA solo si counters corporativos; Global/Corporativo siempre evalúan herencia. */
export const mustEnforceHerenciaForSidebarActor = async (
    actorTipo: AdminActorTipo,
    tieneAsignacion = false,
): Promise<boolean> => {
    if (actorTipo === 'SUPERADMIN') {
        const puedeBypass = await fetchSaPuedeBypassHerencia();
        if (puedeBypass === true) return false;
        return tieneAsignacion || puedeBypass === false;
    }
    if (actorTipo === 'GLOBAL' || actorTipo === 'CORPORATIVO' || actorTipo === 'CLIENTE') return true;
    return false;
};

/** No vaciar sidebar si la API no devolvió herencia o si ids/paths no alinean con el árbol. */
export const filterTreeByHerenciaConRescate = (
    nodes: AdminNavTreeItem[],
    herencia: { idsPermitidos: Set<string>; pathsPermitidos: Set<string>; tieneAsignacion?: boolean },
    logLabel: string
): AdminNavTreeItem[] => {
    const hasHerencia = herencia.idsPermitidos.size > 0 || herencia.pathsPermitidos.size > 0;
    if (!herenciaTenantCancelada() && !hasHerencia && !herencia.tieneAsignacion) return nodes;
    const filtered = filterTreeByAllowedRoutes(nodes, herencia.idsPermitidos, herencia.pathsPermitidos);
    if (filtered.length === 0 && nodes.length > 0) {
        console.warn(
            `[MABS][${logLabel}] Filtro por herencia dejó 0 nodos; usando árbol previo (revisar herencia en API)`
        );
        return filtered;
    }
    return filtered;
};

/** Filtra el catálogo admin por las vistas heredadas; sin asignación ni vistas devuelve el catálogo igual. */
export const filterAdminRoutesByHerenciaConRescate = (
    adminSource: RouteCatalogRow[],
    herencia: { idsPermitidos: Set<string>; pathsPermitidos: Set<string>; tieneAsignacion?: boolean },
    aplicarHerencia: boolean,
    logLabel: string
): RouteCatalogRow[] => {
    if (!aplicarHerencia) return adminSource;
    const hasHerencia = herencia.idsPermitidos.size > 0 || herencia.pathsPermitidos.size > 0;
    if (!herenciaTenantCancelada() && !hasHerencia && !herencia.tieneAsignacion) return adminSource;
    const filtered = adminSource.filter((r) => {
        const routeId = String(r._id || r.iud || '');
        const rel = toRelativeRoutePath(String(r.path || '').replace(/^\/admin\/?/i, ''));
        const pathCandidates = [
            normalizeRoutePath(String(r.path || '')),
            normalizeRoutePath(`/${rel}`),
            normalizeRoutePath(`/admin/${rel}`),
        ];
        if (herencia.idsPermitidos.has(routeId)) return true;
        return pathCandidates.some((p) => herencia.pathsPermitidos.has(p));
    });
    if (filtered.length === 0 && adminSource.length > 0) {
        console.warn(`[MABS][${logLabel}] La asignación heredada no autoriza rutas administrativas`);
        return filtered;
    }
    return filtered;
};

/** Descarta las cachés de herencia y bypass (cambio de permisos o de sesión). */
export const reiniciarCacheHerenciaAdmin = (): void => {
    _herenciaAdminPermitidaPromise = null;
};

/** Descarta el indicador de bypass del SuperAdmin (solo al cerrar sesión). */
export const reiniciarCacheBypassHerencia = (): void => {
    _saPuedeBypassHerenciaCache = null;
    _saPuedeBypassHerenciaPending = null;
};
