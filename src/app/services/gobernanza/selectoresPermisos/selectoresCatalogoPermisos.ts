import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import {
    collectAllNodes,
    esNodoFormularioLike,
    extractPermisoRefIds,
    getEntityId,
    getModuloNodes,
    idsPermisoRefsCoinciden,
    isTenantSuperAdminScopeOption,
    normalizePermisoRefId,
    vistaIdMatchesCatalog,
    type Accion,
    type PermisoItem,
    type Vista,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/**
 * Catálogo de vistas y acciones que un endpoint puede asignar (respetando la regla seleccionada).
 */
export function crearSelectoresCatalogoPermisos(
    getContext: () => Pick<ContextoSelectoresPermisos, 'getFieldValue' | 'ruleCatalog' | 'buildCatalogSelectionFromReglaGlobal' | 'endpointEsReglasGlobalesTenant' | 'resolveTenantGlobalParaReglasEndpoint' | 'vistas' | 'rutasJerarquia' | 'PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS' | 'getCatalogSelection' | 'getPermisosCatalogBase' | 'tenantGlobalActor' | 'saJerarquiaPosicion' | 'permisoData'>,
    deps: {
        actorEsTenantSuperAdmin: () => boolean;
        resolveReglaTechoPermUsuario: (endpointId: string) => Record<string, unknown> | null;
    },
) {
    const { actorEsTenantSuperAdmin, resolveReglaTechoPermUsuario } = deps;
    const getSelectedRuleCatalogKey = (...args: Parameters<((endpointId: string) => string)>) => {
        const { getFieldValue, ruleCatalog } = getContext();
        const ejecutar = (endpointId: string): string => {
            const usaXReglaId = endpointId === 'tenant-actualizar-global-reglas' ||
                endpointId === 'tenant-desactivar-global-reglas' ||
                endpointId === 'tenant-eliminar-global-reglas';
            if (usaXReglaId) {
                const rid = getFieldValue(endpointId, 'x-regla-id').trim();
                return rid && ruleCatalog[rid] ? rid : '';
            }
            if (endpointId === 'tenant-crear-global-reglas') {
                const plantilla = getFieldValue(endpointId, 'reglaPlantillaId').trim();
                if (plantilla && ruleCatalog[plantilla])
                    return plantilla;
            }
            const heredaSelVal = getFieldValue(endpointId, 'heredaGlobal').trim() ||
                getFieldValue(endpointId, 'herenciaAsociada').trim();
            return heredaSelVal && ruleCatalog[heredaSelVal] ? heredaSelVal : '';
        };
        return ejecutar(...args);
    };
    const getExtraVistaIdsReglaPlantillaCrear = (...args: Parameters<((endpointId: string) => Set<string>)>) => {
        const { getFieldValue, ruleCatalog, buildCatalogSelectionFromReglaGlobal } = getContext();
        const ejecutar = (endpointId: string): Set<string> => {
            if (endpointId !== 'tenant-crear-global-reglas')
                return new Set();
            const pk = getFieldValue(endpointId, 'reglaPlantillaId').trim();
            const r = pk && ruleCatalog[pk] ? ruleCatalog[pk] : null;
            if (!r)
                return new Set();
            return new Set(buildCatalogSelectionFromReglaGlobal(r).vistas.map((id) => String(id)));
        };
        return ejecutar(...args);
    };
    const getCatalogoVistaIdsRelacionadas = (...args: Parameters<((endpointId: string, suiteId?: string) => string[])>) => {
        const { endpointEsReglasGlobalesTenant, resolveTenantGlobalParaReglasEndpoint, vistas, rutasJerarquia, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getCatalogSelection } = getContext();
        const ejecutar = (endpointId: string, suiteId = ''): string[] => {
            const { vistasCatalogo } = getPermisosCatalog(endpointId);
            const esReglaSeleccionada = !!getSelectedRuleCatalogKey(endpointId);
            const extraIdsPlantillaCrear = getExtraVistaIdsReglaPlantillaCrear(endpointId);
            const esSA = actorEsTenantSuperAdmin();
            const forzarTechoCatalogo = endpointId === 'perm-usuario-tenant-global';
            const esReglasGlobalesTenant = endpointEsReglasGlobalesTenant(endpointId);
            const tgSelReglas = esReglasGlobalesTenant ? resolveTenantGlobalParaReglasEndpoint(endpointId) : '';
            const tenantGlobalElegidoReglas = Boolean(esReglasGlobalesTenant && tgSelReglas && !isTenantSuperAdminScopeOption(tgSelReglas));
            const allowedVistaIds: Set<string> = esSA
                ? (forzarTechoCatalogo || esReglasGlobalesTenant
                    ? new Set(vistasCatalogo.map((v) => v.id))
                    : new Set<string>())
                : new Set(vistasCatalogo.map((v) => v.id));
            const catalogIds = new Set(vistasCatalogo.map((v) => v.id));
            const hasCatalogFilter = catalogIds.size > 0;
            const vistaIdsActivos = new Set(vistas.map((v) => v.id));
            const suitesFuente = suiteId
                ? rutasJerarquia.filter((suite) => String(getEntityId(suite)) === String(suiteId))
                : rutasJerarquia.filter((suite) => Array.isArray(suite.children) && suite.children.length > 0);
            const relacionadas = new Set<string>();
            const getFormulariosDeModulo = (modulo: unknown) => collectAllNodes(comoLista(leerProp(modulo, 'children'))).filter((f) => {
                const fid = getEntityId(f);
                if (!fid)
                    return false;
                if (allowedVistaIds.size > 0 && !vistaIdMatchesCatalog(fid, vistasCatalogo) && !allowedVistaIds.has(fid)) {
                    let allowed = false;
                    allowedVistaIds.forEach((aid) => {
                        if (idsPermisoRefsCoinciden(aid, fid))
                            allowed = true;
                    });
                    if (!allowed)
                        return false;
                }
                if ((esReglaSeleccionada || tenantGlobalElegidoReglas) && esReglasGlobalesTenant) {
                    return (vistaIdMatchesCatalog(fid, vistasCatalogo) ||
                        extraIdsPlantillaCrear.has(fid) ||
                        esNodoFormularioLike(f));
                }
                if (esReglaSeleccionada) {
                    return (vistaIdsActivos.has(fid) ||
                        esNodoFormularioLike(f) ||
                        extraIdsPlantillaCrear.has(fid));
                }
                return esNodoFormularioLike(f) || (hasCatalogFilter && catalogIds.has(fid));
            });
            suitesFuente.forEach((suite) => {
                getModuloNodes(suite).forEach((modulo) => {
                    getFormulariosDeModulo(modulo).forEach((form) => {
                        const fid = getEntityId(form);
                        if (!fid)
                            return;
                        relacionadas.add(fid);
                    });
                });
            });
            extraIdsPlantillaCrear.forEach((vid) => relacionadas.add(vid));
            if (!relacionadas.size && !suiteId) {
                vistasCatalogo.forEach((vista) => {
                    const fid = String(vista?.id || '').trim();
                    if (fid)
                        relacionadas.add(fid);
                });
            }
            // Parametrización global admin y asignación por usuario: el denominador debe incluir todas las vistas
            // del catálogo plano (recursos en regla/herencia aún no colgados del árbol de suites → evita 50/48).
            if (endpointId === 'perm-admin-tenant-global' ||
                endpointId === 'perm-usuario-tenant-global' ||
                endpointId === 'tenant-crear-global-reglas' ||
                endpointId === 'tenant-actualizar-global-reglas' ||
                PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId)) {
                vistasCatalogo.forEach((vista) => {
                    const fid = String(vista?.id || '').trim();
                    if (fid)
                        relacionadas.add(fid);
                });
            }
            // Asignación por usuario: incluir selección actual solo si está dentro del techo de regla.
            if (endpointId === 'perm-usuario-tenant-global') {
                const rule = resolveReglaTechoPermUsuario(endpointId);
                const techoVistas = rule
                    ? new Set((Array.isArray(rule?.recurso) ? rule.recurso : [])
                        .map((v: unknown) => String((v as {
                        _id?: string;
                        iud?: string;
                    })?._id || (v as {
                        iud?: string;
                    })?.iud || v || '').trim())
                        .filter(Boolean))
                    : null;
                (getCatalogSelection(endpointId).vistas || []).forEach((vid) => {
                    const id = String(vid || '').trim();
                    if (!id)
                        return;
                    if (techoVistas && !techoVistas.has(id))
                        return;
                    relacionadas.add(id);
                });
            }
            return Array.from(relacionadas);
        };
        return ejecutar(...args);
    };
    const getPermisosCatalog = (...args: Parameters<((endpointId: string, ruleIdOverride?: string, deltaOverride?: unknown) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    })>) => {
        const { getPermisosCatalogBase, tenantGlobalActor, saJerarquiaPosicion, getFieldValue, ruleCatalog, buildCatalogSelectionFromReglaGlobal } = getContext();
        const ejecutar = (endpointId: string, ruleIdOverride?: string, deltaOverride?: unknown) => {
            const catalogo = getPermisosCatalogBase(endpointId, ruleIdOverride, deltaOverride);
            if (endpointId !== 'tenant-actualizar-global-reglas')
                return catalogo;
            const actorEsDiosRaiz = String(tenantGlobalActor?.rol || '').trim().toUpperCase() === 'DIOS' || saJerarquiaPosicion.esRaizPrimera;
            if (actorEsDiosRaiz)
                return catalogo;
            const reglaId = String(ruleIdOverride || getFieldValue(endpointId, 'x-regla-id') || '').trim();
            const regla = reglaId ? ruleCatalog[reglaId] : null;
            if (!regla)
                return catalogo;
            const propias = buildCatalogSelectionFromReglaGlobal(regla).vistas.map((id) => String(id));
            if (!propias.length)
                return catalogo;
            const esPropia = (id: string): boolean => propias.some((propia: string) => propia === String(id) || idsPermisoRefsCoinciden(propia, String(id)));
            return {
                ...catalogo,
                vistasCatalogo: catalogo.vistasCatalogo.filter((vista) => esPropia(String(vista?.id || ''))),
            };
        };
        return ejecutar(...args);
    };
    const resolverVistaDesdeRutasSeguridad = (...args: Parameters<((rawId: string) => Vista)>) => {
        const { vistas, rutasJerarquia } = getContext();
        const ejecutar = (rawId: string): Vista => {
            const id = String(rawId || '').trim();
            if (!id)
                return { id: '', label: '', path: '' };
            const fromList = vistas.find((v) => v.id === id);
            if (fromList)
                return { id, label: fromList.label, path: fromList.path };
            for (const suite of rutasJerarquia) {
                const suiteId = getEntityId(suite);
                if (suiteId === id) {
                    return {
                        id,
                        label: String(suite?.name || suite?.path || id),
                        path: String(suite?.path || ''),
                    };
                }
                const hit = collectAllNodes(suite.children || []).find((n) => String(leerProp(n, '_id') || '') === id);
                if (hit) {
                    return {
                        id,
                        label: String(leerProp(hit, 'name') || leerProp(hit, 'path') || id),
                        path: String(leerProp(hit, 'path') || ''),
                    };
                }
            }
            return { id, label: id, path: '' };
        };
        return ejecutar(...args);
    };
    const getPermisos = (...args: Parameters<((endpointId: string) => PermisoItem[])>) => {
        const { permisoData } = getContext();
        const ejecutar = (endpointId: string): PermisoItem[] => permisoData[endpointId] || [{ vistaId: '', accionId: [] }];
        return ejecutar(...args);
    };
    const getAccionesPorVistaDesdeRegla = (...args: Parameters<((endpointId: string) => Map<string, string[]>)>) => {
        const { getFieldValue, ruleCatalog } = getContext();
        const ejecutar = (endpointId: string): Map<string, string[]> => {
            const ruleId = getFieldValue(endpointId, 'x-regla-id').trim();
            const rule = ruleCatalog[ruleId];
            const map = new Map<string, string[]>();
            if (!rule)
                return map;
            const global = extractPermisoRefIds(leerProp(rule, 'accionesUsu'));
            const permisosDetalle = comoLista(leerProp(rule, 'permisos'));
            permisosDetalle.forEach((p) => {
                const vistaId = normalizePermisoRefId(leerProp(p, 'vistaId'));
                const accionIds = extractPermisoRefIds(leerProp(p, 'accionId'));
                if (vistaId)
                    map.set(vistaId, accionIds.length ? accionIds : global);
            });
            if (!permisosDetalle.length) {
                comoLista(leerProp(rule, 'recurso')).forEach((r) => {
                    const vistaId = normalizePermisoRefId(r);
                    if (vistaId)
                        map.set(vistaId, global);
                });
            }
            return map;
        };
        return ejecutar(...args);
    };
    return { getSelectedRuleCatalogKey, getExtraVistaIdsReglaPlantillaCrear, getCatalogoVistaIdsRelacionadas, getPermisosCatalog, resolverVistaDesdeRutasSeguridad, getPermisos, getAccionesPorVistaDesdeRegla };
}
