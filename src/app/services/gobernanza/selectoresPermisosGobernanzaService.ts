import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
/** @module Seleccion de permisos, usuarios y tenants. */
import { requiereSelectorUsuariosSa, type DiosReglaSaMeta } from "@/app/services/gobernanza/support/diosReglaAlcanceHelpers";
import { type SaPosicionJerarquia } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { collectAllNodes, esNodoFormularioLike, extractPermisoRefIds, findReglaPlataformaPorSuperAdmin, getEntityId, getModuloNodes, idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, normalizePermisoRefId, vistaIdMatchesCatalog, type Accion, type CatalogSelection, type GenericSelectOption, type HeredaGlobalOption, type HeredaScope, type NodoRuta, type PermisoItem, type SaJerarquiaMeta, type TenantCorporativoOption, type TenantGlobal, type Vista } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { filtrarIndiceSaSubarbol, type SaJerarquiaCounterIndice } from "@/app/services/gobernanza/support/saJerarquiaCounterFilter";
import { formatSaJerarquiaOptionLabel, formatSaUsuarioParametrizarLabel } from "@/app/services/gobernanza/support/saJerarquiaLabels";
import { expandTenantGlobalDescendants, filtrarTenantGlobalesAlcanceJwtReglasGlobales, filtrarTenantGlobalesPorJerarquiaSuperAdmin, filtrarTenantGlobalesPorSaElegido, tenantGlobalOptionsFromJerarquiaUsuarios } from "@/app/services/gobernanza/support/tenantGlobalJerarquiaHelpers";
import { type JerarquiaResponse } from "@/app/services/tenantUsuariosService";
import type { EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { isOpaqueDocumentId } from "@/app/utils/entityPublicId";
import React from "react";
/** Seleccion de permisos, usuarios y tenants. */
export function crearSelectoresPermisosGobernanza(getContext: () => {
    buildDiosReglaSaMetasMap: () => Map<string, DiosReglaSaMeta>;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getDiosReglaUsuariosPorTenantSel: (endpointId: string) => Record<string, string[]>;
    getFieldValue: (endpointId: string, key: string) => string;
    ruleCatalog: Record<string, any>;
    buildCatalogSelectionFromReglaGlobal: (rule: any) => CatalogSelection;
    endpointEsReglasGlobalesTenant: (endpointId: string) => boolean;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    vistas: Vista[];
    rutasJerarquia: NodoRuta[];
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    getCatalogSelection: (endpointId: string) => CatalogSelection;
    tenantGlobales: TenantGlobal[];
    herenciasUsuario: any[];
    herenciasExistentesPorTG: Record<string, any[]>;
    heredaGlobalOptions: HeredaGlobalOption[];
    heredaGlobalScopeById: Record<string, HeredaScope>;
    usuariosDestinoSel: Record<string, string[]>;
    tenantCorporativos: TenantCorporativoOption[];
    resolveSaIdsEquivalentes: (saId: string) => Set<string>;
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    preferredActionId: string | null;
    initialEndpointId: string | null;
    tenantSuperAdminsJerarquiaCounters: SaJerarquiaMeta[];
    saFilterByEndpoint: Record<string, string>;
    jerarquiaSaCounters: SaJerarquiaCounterIndice[];
    jerarquiaUsuariosRef: React.RefObject<JerarquiaResponse | null>;
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN: Set<string>;
    ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA: Set<string>;
    tenantGlobalesOpcionesDesdeReglasPorSa: (saId: string, catalogOverride?: Record<string, any>) => TenantGlobal[];
    saJerarquiaConCorporativo: boolean;
    getPermisosCatalogBase: (endpointId: string, ruleIdOverride?: string, deltaOverride?: any) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    };
    saJerarquiaPosicion: SaPosicionJerarquia;
    permisoData: Record<string, PermisoItem[]>;
}) {
    const validarAlcanceDiosRegla = (...args: Parameters<((endpointId: string) => void)>) => {
        const { buildDiosReglaSaMetasMap, tenantGlobalActor, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel } = getContext();
        const ejecutar = (endpointId: string): void => {
            const metaById = buildDiosReglaSaMetasMap();
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const tenants = getDiosReglaTenantsSel(endpointId);
            const effectiveTenants = tenants.length ? tenants : jwtSa ? [jwtSa] : [];
            if (!effectiveTenants.length) {
                throw new Error('Selecciona al menos un Tenant SuperAdmin para la regla DIOS.');
            }
            const usuariosMap = getDiosReglaUsuariosPorTenantSel(endpointId);
            for (const saId of effectiveTenants) {
                const meta = metaById.get(saId);
                if (!requiereSelectorUsuariosSa(meta))
                    continue;
                const sel = usuariosMap[saId] ?? [];
                if (!sel.length) {
                    throw new Error(`El tenant ${formatSaUsuarioParametrizarLabel(meta || { id: saId })} tiene varios usuarios: elige al menos uno.`);
                }
            }
        };
        return ejecutar(...args);
    };
    const actorEsTenantSuperAdmin = (...args: Parameters<(() => boolean)>) => {
        const { tenantGlobalActor } = getContext();
        const ejecutar = (): boolean => Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        return ejecutar(...args);
    };
    const actorEsTenantGlobalScope = (...args: Parameters<(() => boolean)>) => {
        const { tenantGlobalActor } = getContext();
        const ejecutar = (): boolean => Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim()) &&
            !Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        return ejecutar(...args);
    };
    const actorEsTenantCorporativoScope = (...args: Parameters<(() => boolean)>) => {
        const { tenantGlobalActor } = getContext();
        const ejecutar = (): boolean => Boolean(String(tenantGlobalActor?.tenantCorporativoId || '').trim()) &&
            !actorEsTenantSuperAdmin() &&
            !actorEsTenantGlobalScope();
        return ejecutar(...args);
    };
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
            const getFormulariosDeModulo = (modulo: any) => collectAllNodes(modulo.children || []).filter((f) => {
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
    const getTenantGlobalOptionsForPermUsuario = (...args: Parameters<(() => HeredaGlobalOption[])>) => {
        const { tenantGlobalActor, tenantGlobales } = getContext();
        const ejecutar = (): HeredaGlobalOption[] => {
            const actorTg = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!actorTg)
                return [];
            const tg = tenantGlobales.find((t) => String(t?.id || '').trim() === actorTg);
            return [{ id: actorTg, label: tg ? tg.label : `tenantGlobal | ${actorTg}` }];
        };
        return ejecutar(...args);
    };
    const getHeredaOptionsPermitidasPorTenantGlobal = (...args: Parameters<((tenantGlobalId: string) => HeredaGlobalOption[])>) => {
        const { herenciasUsuario, herenciasExistentesPorTG, tenantGlobales, ruleCatalog, heredaGlobalOptions, heredaGlobalScopeById } = getContext();
        const ejecutar = (tenantGlobalId: string): HeredaGlobalOption[] => {
            const tg = String(tenantGlobalId || '').trim();
            if (!tg)
                return [];
            if (actorEsTenantSuperAdmin()) {
                // 1. Buscar herenciaGlobal directa del tenant seleccionado.
                //    Combina herenciasUsuario + herenciasExistentesPorTG[tg] (cargadas dinÃ¡micamente al seleccionar TG).
                const herenciasDelTG: any[] = [
                    ...herenciasUsuario,
                    ...(herenciasExistentesPorTG[tg] || []),
                ];
                const herenciaDirecta = herenciasDelTG.filter((h: any) => {
                    const hTg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                    const tieneVistas = Array.isArray(h?.vistas) && h.vistas.length > 0;
                    const tieneAcciones = Array.isArray(h?.acciones) && h.acciones.length > 0;
                    const esDirecta = !String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim();
                    return hTg === tg && tieneVistas && tieneAcciones && esDirecta;
                });
                if (herenciaDirecta.length > 0) {
                    const reglasParaTg: HeredaGlobalOption[] = [];
                    const seenReglas = new Set<string>();
                    const tgInfoRegla = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                    const tgRolNombre = tgInfoRegla ? String(tgInfoRegla.label).split('|')[0].trim().toUpperCase() : '';
                    Object.entries(ruleCatalog).forEach(([reglaId, rule]: [
                        string,
                        any
                    ]) => {
                        const nvlRoles = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles : [];
                        const coincide = nvlRoles.some((x: any) => {
                            const xId = String(x?._id || x || '').trim();
                            const xRol = String(x?.rolesMabs?.rol || (Array.isArray(x?.rolesMabs) ? x.rolesMabs[0]?.rol : '') || '').trim().toUpperCase();
                            return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                        });
                        if (!coincide || seenReglas.has(reglaId))
                            return;
                        seenReglas.add(reglaId);
                        const vCount = Array.isArray(rule?.recurso) ? rule.recurso.length : 0;
                        const aCount = Array.isArray(rule?.accionesUsu) ? rule.accionesUsu.length : 0;
                        const tenantRef = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles[0] : null;
                        const rolNombre = String(tenantRef?.rolesMabs?.rol ||
                            (Array.isArray(tenantRef?.rolesMabs) ? tenantRef.rolesMabs[0]?.rol : '') ||
                            rule?.nombre || rule?.name || rule?.titulo || '').trim();
                        const label = rolNombre
                            ? `${rolNombre} | Regla TG | Vistas:${vCount} | Acciones:${aCount}`
                            : `Regla TG | Vistas:${vCount} | Acciones:${aCount}`;
                        reglasParaTg.push({ id: reglaId, label });
                    });
                    if (reglasParaTg.length > 0)
                        return reglasParaTg;
                    // El tenant ya tiene herencia parametrizada - mostrar esa (y solo esa)
                    const tgInfo = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                    const tgNombre = tgInfo ? String(tgInfo.label).split('|')[0].trim() : tg.slice(-6);
                    const seen = new Set<string>();
                    const opts: HeredaGlobalOption[] = [];
                    herenciaDirecta.forEach((h: any) => {
                        const hId = String(h?.iud || h?._id || '').trim();
                        if (!hId || seen.has(hId))
                            return;
                        seen.add(hId);
                        const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                        const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                        opts.push({ id: hId, label: `${tgNombre} | Vistas:${vCount} | Acciones:${aCount}` });
                    });
                    return opts;
                }
                // 2. El tenant NO tiene herencia â†’ mostrar reglas parametrizadas sobre su rol.
                //    Coincidencia primaria: rolesMabs.rol del TG. Secundaria: _id del TG en generacionGlovallNvlRoles.
                const tgInfo = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                const tgRolNombre = tgInfo ? String(tgInfo.label).split('|')[0].trim().toUpperCase() : '';
                const reglasParaTg: HeredaGlobalOption[] = [];
                const seenReglas = new Set<string>();
                Object.entries(ruleCatalog).forEach(([reglaId, rule]: [
                    string,
                    any
                ]) => {
                    const nvlRoles = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles : [];
                    const coincide = nvlRoles.some((x: any) => {
                        const xId = String(x?._id || x || '').trim();
                        const xRol = String(x?.rolesMabs?.rol || (Array.isArray(x?.rolesMabs) ? x.rolesMabs[0]?.rol : '') || '').trim().toUpperCase();
                        // Coincide si el ID del TG coincide, O si el rol del TG coincide
                        return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                    });
                    if (coincide && !seenReglas.has(reglaId)) {
                        seenReglas.add(reglaId);
                        const vCount = Array.isArray(rule?.recurso) ? rule.recurso.length : 0;
                        const aCount = Array.isArray(rule?.accionesUsu) ? rule.accionesUsu.length : 0;
                        // El modelo reglas no tiene campo nombre - se deriva del rolesMabs.rol del primer tenantGlobal asignado
                        const tenantRef = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles[0] : null;
                        const rolNombre = String(tenantRef?.rolesMabs?.rol ||
                            (Array.isArray(tenantRef?.rolesMabs) ? tenantRef.rolesMabs[0]?.rol : '') ||
                            rule?.nombre || rule?.name || rule?.titulo || '').trim();
                        const label = rolNombre
                            ? `${rolNombre} | Vistas:${vCount} | Acciones:${aCount}`
                            : `Regla | Vistas:${vCount} | Acciones:${aCount}`;
                        reglasParaTg.push({ id: reglaId, label });
                    }
                });
                if (reglasParaTg.length > 0)
                    return reglasParaTg;
                // 3. Sin herencia directa ni reglas para este TG → retornar [] para que el catalogo
                //    caiga al "last resort" y muestre todas las rutasSeguridad disponibles.
                return [];
            }
            // TenantGlobal branch: filtrar por tenantGlobal ID
            const ids = new Set<string>();
            herenciasUsuario.forEach((h: any) => {
                const tgH = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                if (tgH === tg) {
                    // Herencia directa (sin heredaGlobal): usar su propio _id
                    const hId = String(h?.iud || h?._id || '').trim();
                    if (hId)
                        ids.add(hId);
                }
            });
            const byTg = herenciasUsuario
                .filter((h: any) => ids.has(String(h?.iud || h?._id || '').trim()))
                .map((h: any) => {
                const hId = String(h?.iud || h?._id || '').trim();
                const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                return { id: hId, label: `Herencia TG | Vistas:${vCount} | Acciones:${aCount}` };
            });
            if (byTg.length)
                return byTg;
            return heredaGlobalOptions.filter((opt) => heredaGlobalScopeById[opt.id] === 'tenantGlobal');
        };
        return ejecutar(...args);
    };
    const getHerenciasUsuariosSeleccionadosParaPermUsuario = (...args: Parameters<((tenantGlobalId: string) => HeredaGlobalOption[])>) => {
        const { usuariosDestinoSel, herenciasUsuario, herenciasExistentesPorTG } = getContext();
        const ejecutar = (tenantGlobalId: string): HeredaGlobalOption[] => {
            const tg = String(tenantGlobalId || '').trim();
            if (!tg)
                return [];
            const endpointId = 'perm-usuario-tenant-global';
            const usuariosSel = new Set((usuariosDestinoSel[endpointId] || []).map((id) => String(id).trim()).filter(Boolean));
            if (!usuariosSel.size)
                return [];
            const rows = [
                ...herenciasUsuario,
                ...(herenciasExistentesPorTG[tg] || []),
            ];
            const seen = new Set<string>();
            return rows
                .map((h: any) => {
                const hId = String(h?.iud || h?._id || '').trim();
                const hTg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                const uId = String(h?.usuarioId?._id || h?.usuarioId || '').trim();
                if (!hId || hTg !== tg || !usuariosSel.has(uId) || seen.has(hId))
                    return null;
                seen.add(hId);
                const usuario = String(h?.usuarioId?.nombre || h?.usuarioId?.name || h?.usuarioId?.correo || h?.usuarioId?.email || uId).trim();
                const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                return {
                    id: hId,
                    label: `${usuario || 'Usuario'} | Vistas:${vCount} | Acciones:${aCount}`,
                };
            })
                .filter(Boolean) as HeredaGlobalOption[];
        };
        return ejecutar(...args);
    };
    const getHerenciaGlobalOpcionesParaTG = (...args: Parameters<(() => HeredaGlobalOption[])>) => {
        const { tenantGlobalActor, herenciasUsuario } = getContext();
        const ejecutar = (): HeredaGlobalOption[] => {
            const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!tgId)
                return [];
            const seen = new Set<string>();
            const opts: HeredaGlobalOption[] = [];
            herenciasUsuario.forEach((h: any) => {
                const hTg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                if (hTg !== tgId)
                    return;
                // herenciaGlobal records del TG no tienen heredaGlobal - usar su propio _id
                const hId = String(h?.iud || h?._id || '').trim();
                if (!hId || seen.has(hId))
                    return;
                seen.add(hId);
                const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                const label = `Herencia TG | Vistas:${vCount} | Acciones:${aCount}`;
                opts.push({ id: hId, label });
            });
            return opts;
        };
        return ejecutar(...args);
    };
    const getCorporativosDelTG = (...args: Parameters<(() => TenantCorporativoOption[])>) => {
        const { tenantGlobalActor, tenantCorporativos } = getContext();
        const ejecutar = (): TenantCorporativoOption[] => {
            const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!tgId)
                return [];
            return tenantCorporativos.filter((tc) => String(tc.tenantGlobalId || '').trim() === tgId);
        };
        return ejecutar(...args);
    };
    const getCorporativoByHerencia = (...args: Parameters<((heredaId: string) => string | null)>) => {
        const { herenciasUsuario } = getContext();
        const ejecutar = (heredaId: string): string | null => {
            const h = herenciasUsuario.find((h: any) => String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim() === heredaId);
            if (!h)
                return null;
            const tc = String((typeof h?.tenantCorporativo === 'object' ? h.tenantCorporativo?._id : undefined) || h?.tenantCorporativo || '').trim();
            const tcNombre = String(h?.tenantCorporativo?.razon_social || h?.tenantCorporativo?.titulo || '').trim();
            return tc ? (tcNombre ? `${tcNombre} | ${tc}` : tc) : null;
        };
        return ejecutar(...args);
    };
    const labelUsuarioDesdeJerarquia = (...args: Parameters<((u: any) => string)>) => {
        const ejecutar = (u: any): string => {
            const perfil = u?.perfil ?? u?.perfilGlobal ?? null;
            const nombre = [perfil?.nombre, perfil?.apellido].filter(Boolean).join(' ').trim();
            const correo = String(u?.correo || '').trim();
            const rol = String(u?.rol || '').trim();
            const base = nombre || correo || String(u?.iud || u?._id || '').trim();
            return rol ? `${base} · ${rol}` : base;
        };
        return ejecutar(...args);
    };
    const buscarNodoTenantGlobalEnArbol = (...args: Parameters<((nodos: any[], tgId: string) => any | null)>) => {
        const ejecutar = (nodos: any[], tgId: string): any | null => {
            const idBuscado = String(tgId || '').trim();
            if (!idBuscado || !Array.isArray(nodos))
                return null;
            for (const n of nodos) {
                const id = String(n?.tenantGlobal?.iud || n?.tenantGlobal?._id || '').trim();
                if (id === idBuscado)
                    return n;
                const subs = Array.isArray(n?.subTenantGlobales) ? n.subTenantGlobales : [];
                const found = buscarNodoTenantGlobalEnArbol(subs, idBuscado);
                if (found)
                    return found;
            }
            return null;
        };
        return ejecutar(...args);
    };
    const endpointEsReglasGlobalesJerarquia = ((...args: Parameters<((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas")>) => {
        const ejecutar = (endpointId: string) => endpointId === 'tenant-crear-global-reglas' || endpointId === 'tenant-actualizar-global-reglas';
        return ejecutar(...args);
    }) as ((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas");
    const endpointExcluyeUsuariosSuperAdminEnTenantGlobal = ((...args: Parameters<((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas" | "perm-usuario-tenant-global")>) => {
        const ejecutar = (endpointId: string) => endpointEsReglasGlobalesJerarquia(endpointId) || endpointId === 'perm-usuario-tenant-global';
        return ejecutar(...args);
    }) as ((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas" | "perm-usuario-tenant-global");
    const rolExcluirReglasGlobales = (...args: Parameters<((rolRaw: unknown) => boolean)>) => {
        const ejecutar = (rolRaw: unknown): boolean => {
            const r = String(rolRaw || '')
                .trim()
                .toUpperCase()
                .normalize('NFD')
                .replace(/\s+/g, ' ');
            if (!r)
                return false;
            if (r === 'DIOS' || r === 'SUPERADMIN')
                return true;
            if (r.includes('SUPERADMIN') && !r.includes('ADMINISTRAD'))
                return true;
            return false;
        };
        return ejecutar(...args);
    };
    const collectUsuariosListaParaTenantGlobal = (...args: Parameters<((jerarquia: any, tenantGlobalId: string, opts?: {
        globalesReglas?: boolean;
    }) => {
        id: string;
        label: string;
    }[])>) => {
        const ejecutar = (jerarquia: any, tenantGlobalId: string, opts?: {
            globalesReglas?: boolean;
        }): {
            id: string;
            label: string;
        }[] => {
            const globalesReglas = opts?.globalesReglas === true;
            const tgId = String(tenantGlobalId || '').trim();
            const lista: {
                id: string;
                label: string;
            }[] = [];
            const extraerUsuario = (u: any) => {
                if (globalesReglas && rolExcluirReglasGlobales(u?.rol))
                    return;
                const id = String(u?.iud || u?._id || '').trim();
                if (!id)
                    return;
                lista.push({ id, label: labelUsuarioDesdeJerarquia(u) });
            };
            const extraerDeNodo = (nodo: any) => {
                const uArr = Array.isArray(nodo?.usuarios) ? nodo.usuarios : [];
                uArr.forEach(extraerUsuario);
                if (!globalesReglas) {
                    const saRama = Array.isArray(nodo?.usuariosTenantSuperAdmin) ? nodo.usuariosTenantSuperAdmin : [];
                    saRama.forEach(extraerUsuario);
                }
                const hijos = Array.isArray(nodo?.hijos) ? nodo.hijos : [];
                hijos.forEach(extraerDeNodo);
                const corps = Array.isArray(nodo?.corporativos) ? nodo.corporativos : [];
                corps.forEach(extraerDeNodo);
                const subs = Array.isArray(nodo?.subTenantGlobales) ? nodo.subTenantGlobales : [];
                subs.forEach(extraerDeNodo);
            };
            const tgRows: any[] = Array.isArray(jerarquia?.tenantsGlobales) ? jerarquia.tenantsGlobales : [];
            if (tgId) {
                const tgMatch = buscarNodoTenantGlobalEnArbol(tgRows, tgId) ||
                    tgRows.find((tg: any) => String(tg?.tenantGlobal?.iud || tg?.tenantGlobal?._id || '').trim() === tgId);
                if (tgMatch)
                    extraerDeNodo(tgMatch);
            }
            else {
                tgRows.forEach(extraerDeNodo);
            }
            return Array.from(new Map(lista.map((u) => [u.id, u])).values());
        };
        return ejecutar(...args);
    };
    const resolveReglaTechoPermUsuario = (...args: Parameters<((endpointId: string) => Record<string, unknown> | null)>) => {
        const { getFieldValue, ruleCatalog, herenciasUsuario, tenantGlobalActor } = getContext();
        const ejecutar = (endpointId: string): Record<string, unknown> | null => {
            const selectedHeredaGlobal = getFieldValue(endpointId, 'heredaGlobal').trim();
            if (selectedHeredaGlobal && ruleCatalog[selectedHeredaGlobal]) {
                return ruleCatalog[selectedHeredaGlobal];
            }
            const herencia = selectedHeredaGlobal
                ? herenciasUsuario.find((h: any) => String(h?.iud || h?._id || '').trim() === selectedHeredaGlobal)
                : null;
            const ruleRef = String(herencia?.heredaGlobal?._id || herencia?.heredaGlobal || '').trim();
            if (ruleRef && ruleCatalog[ruleRef])
                return ruleCatalog[ruleRef];
            const tgScope = actorEsTenantGlobalScope()
                ? String(tenantGlobalActor?.tenantGlobalId || '').trim()
                : getFieldValue(endpointId, 'tenantGlobalScope').trim();
            const reglaId = resolverReglaParametrizadaParaTenantGlobal(tgScope);
            return reglaId && ruleCatalog[reglaId] ? ruleCatalog[reglaId] : null;
        };
        return ejecutar(...args);
    };
    const recortarSeleccionAlTechoRegla = (...args: Parameters<((endpointId: string, vistas: string[], acciones: string[]) => CatalogSelection)>) => {
        const ejecutar = (endpointId: string, vistas: string[], acciones: string[]): CatalogSelection => {
            if (endpointId !== 'perm-usuario-tenant-global') {
                return { vistas, acciones };
            }
            const rule = resolveReglaTechoPermUsuario(endpointId);
            if (!rule)
                return { vistas, acciones };
            const getId = (value: unknown): string => String((value as {
                _id?: string;
                iud?: string;
            })?._id || (value as {
                iud?: string;
            })?.iud || value || '').trim();
            const techoVistas = new Set((Array.isArray(rule?.recurso) ? rule.recurso : []).map((v) => getId(v)).filter(Boolean));
            const techoAcciones = new Set((Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : []).map((a) => getId(a)).filter(Boolean));
            return {
                vistas: vistas.filter((id) => techoVistas.has(id)),
                acciones: acciones.filter((id) => techoAcciones.has(id)),
            };
        };
        return ejecutar(...args);
    };
    const resolverReglaParametrizadaParaTenantGlobal = (...args: Parameters<((tgId: string) => string | null)>) => {
        const { tenantGlobales, tenantGlobalActor, ruleCatalog } = getContext();
        const ejecutar = (tgId: string): string | null => {
            const tg = String(tgId || '').trim();
            if (!tg)
                return null;
            const tgInfo = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
            const tgRolNombre = tgInfo ? String(tgInfo.label).split('|')[0].trim().toUpperCase() : '';
            const saId = String(tgInfo?.tenantSuperAdmin || tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (saId) {
                const reglaSa = findReglaPlataformaPorSuperAdmin(ruleCatalog, saId);
                if (reglaSa) {
                    const entry = Object.entries(ruleCatalog).find(([, rule]) => rule === reglaSa);
                    if (entry?.[0])
                        return entry[0];
                    const rid = String(reglaSa?._id || reglaSa?.iud || '').trim();
                    if (rid)
                        return rid;
                }
            }
            for (const [reglaId, rule] of Object.entries(ruleCatalog)) {
                const nvlRoles = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles : [];
                const coincide = nvlRoles.some((x: any) => {
                    const xId = String(x?._id || x?.iud || x || '').trim();
                    const xRol = String(x?.rolesMabs?.rol || (Array.isArray(x?.rolesMabs) ? x.rolesMabs[0]?.rol : '') || '').trim().toUpperCase();
                    return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                });
                if (coincide)
                    return reglaId;
            }
            return null;
        };
        return ejecutar(...args);
    };
    const getTenantCorporativoOptions = (...args: Parameters<((endpointId: string) => TenantCorporativoOption[])>) => {
        const { getFieldValue, tenantCorporativos, herenciasUsuario } = getContext();
        const ejecutar = (endpointId: string): TenantCorporativoOption[] => {
            const tenantGlobalId = getFieldValue(endpointId, 'tenantGlobal').trim();
            if (!tenantGlobalId || isTenantSuperAdminScopeOption(tenantGlobalId))
                return [];
            const unique = new Map<string, TenantCorporativoOption>();
            tenantCorporativos
                .filter((c) => c.tenantGlobalId === tenantGlobalId)
                .forEach((c) => unique.set(c.id, c));
            herenciasUsuario.forEach((h: any) => {
                const tg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                const tc = String((typeof h?.tenantCorporativo === 'object' ? h.tenantCorporativo?._id : undefined) || h?.tenantCorporativo || '').trim();
                if (!tc || tg !== tenantGlobalId || unique.has(tc))
                    return;
                unique.set(tc, { id: tc, tenantGlobalId, label: `${tc}` });
            });
            return Array.from(unique.values());
        };
        return ejecutar(...args);
    };
    const resolveEffectiveSaParaComboTg = (...args: Parameters<((endpointId: string) => string)>) => {
        const { tenantGlobalActor, getFieldValue, tenantGlobales } = getContext();
        const ejecutar = (endpointId: string): string => {
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const raw = String(getFieldValue(endpointId, 'tenantGlobal') || '').trim();
            if (raw && isTenantSuperAdminScopeOption(raw)) {
                const picked = raw.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
                if (picked)
                    return picked;
            }
            if (raw && isOpaqueDocumentId(raw)) {
                const row = tenantGlobales.find((t) => String(t.id || '').trim() === raw);
                const sa = String(row?.tenantSuperAdmin || '').trim();
                if (sa)
                    return sa;
            }
            return jwtSa;
        };
        return ejecutar(...args);
    };
    const filtrarSaMetasPorSubarbolJerarquia = (...args: Parameters<((metas: SaJerarquiaMeta[], indice: SaJerarquiaCounterIndice[], anclaSaId: string, opts?: {
        incluirAncestros?: boolean;
        incluirDescendientes?: boolean;
    }) => SaJerarquiaMeta[])>) => {
        const { resolveSaIdsEquivalentes } = getContext();
        const ejecutar = (metas: SaJerarquiaMeta[], indice: SaJerarquiaCounterIndice[], anclaSaId: string, opts: {
            incluirAncestros?: boolean;
            incluirDescendientes?: boolean;
        } = {}): SaJerarquiaMeta[] => {
            if (!metas.length)
                return [];
            const ancla = String(anclaSaId || '').trim();
            if (!indice.length || !ancla)
                return metas;
            const anclaEnIndice = indice.some((row) => String(row.tenantSuperAdminId || '').trim() === ancla ||
                idsPermisoRefsCoinciden(row.tenantSuperAdminId, ancla));
            if (!anclaEnIndice)
                return metas;
            const allowedRows = filtrarIndiceSaSubarbol(indice, {
                anclaSaId: ancla,
                incluirAncestros: opts.incluirAncestros ?? true,
                incluirDescendientes: opts.incluirDescendientes ?? true,
            });
            const codigosPermitidos = new Set(allowedRows.map((r) => String(r.codigoJerarquia || '').trim()).filter(Boolean));
            const idsPermitidos = new Set<string>();
            allowedRows.forEach((row) => {
                const id = String(row.tenantSuperAdminId || '').trim();
                if (!id)
                    return;
                idsPermitidos.add(id);
                resolveSaIdsEquivalentes(id).forEach((v) => idsPermitidos.add(v));
            });
            const matched = metas.filter((m) => {
                const mid = String(m?.id || '').trim();
                if (!mid)
                    return false;
                if (idsPermitidos.has(mid))
                    return true;
                for (const pid of idsPermitidos) {
                    if (idsPermisoRefsCoinciden(pid, mid))
                        return true;
                }
                const cod = String(m?.codigoJerarquia || '').trim();
                return Boolean(cod && codigosPermitidos.has(cod));
            });
            return matched.length ? matched : metas;
        };
        return ejecutar(...args);
    };
    const resolveActiveReglasEndpointId = (...args: Parameters<(() => string | null)>) => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, preferredActionId, initialEndpointId } = getContext();
        const ejecutar = (): string | null => {
            const fromModal = String(endpointModal?.id || '').trim();
            if (fromModal)
                return fromModal;
            if (useModuloInlineFlow) {
                return (String(inlineModuloMenu.activeEndpoint?.id || preferredActionId || initialEndpointId || '').trim() ||
                    null);
            }
            return null;
        };
        return ejecutar(...args);
    };
    const resolveSaJerarquiaMetasVisibles = (...args: Parameters<((endpointId: string) => SaJerarquiaMeta[])>) => {
        const { tenantSuperAdminsJerarquiaCounters, saFilterByEndpoint, tenantGlobalActor, jerarquiaSaCounters } = getContext();
        const ejecutar = (endpointId: string): SaJerarquiaMeta[] => {
            const metas = tenantSuperAdminsJerarquiaCounters;
            if (!metas.length)
                return [];
            const anclaSa = endpointId === 'tenant-actualizar-global-reglas'
                ? String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim()
                : resolveEffectiveSaParaComboTg(endpointId);
            if (!jerarquiaSaCounters.length || !anclaSa) {
                return metas;
            }
            // Solo hacia abajo: el SA ve su propio tenant y sus descendientes, nunca a sus ascendientes (el padre).
            return filtrarSaMetasPorSubarbolJerarquia(metas, jerarquiaSaCounters, anclaSa, {
                incluirAncestros: false,
                incluirDescendientes: true,
            });
        };
        return ejecutar(...args);
    };
    const resolveUniversoTenantGlobalesState = (...args: Parameters<(() => TenantGlobal[])>) => {
        const { tenantGlobales, jerarquiaUsuariosRef, tenantGlobalSelects } = getContext();
        const ejecutar = (): TenantGlobal[] => {
            const byId = new Map<string, TenantGlobal>();
            const mergeRows = (rows: TenantGlobal[]) => {
                rows.forEach((t) => {
                    const id = String(t.id || '').trim();
                    if (!id)
                        return;
                    const prev = byId.get(id);
                    byId.set(id, prev
                        ? {
                            ...prev,
                            ...t,
                            label: (prev.label && prev.label.length > (t.label || '').length ? prev.label : t.label) || prev.label || id,
                            tenantSuperAdmin: prev.tenantSuperAdmin || t.tenantSuperAdmin,
                            tenantGlobalAdmin: prev.tenantGlobalAdmin || t.tenantGlobalAdmin,
                        }
                        : t);
                });
            };
            mergeRows(tenantGlobales);
            mergeRows(tenantGlobalOptionsFromJerarquiaUsuarios(jerarquiaUsuariosRef.current).map((row) => ({
                id: row.id,
                label: row.label,
                corporativo: row.corporativo,
                tenantSuperAdmin: row.tenantSuperAdmin,
                tenantGlobalAdmin: row.tenantGlobalAdmin,
            })));
            (tenantGlobalSelects.tenantGlobalRef || []).forEach((o) => {
                const id = String(o.id || '').trim();
                if (!id)
                    return;
                mergeRows([{ id, label: String(o.label || id) }]);
            });
            return Array.from(byId.values());
        };
        return ejecutar(...args);
    };
    const getTenantGlobalOptions = (...args: Parameters<((endpointId: string) => TenantGlobal[])>) => {
        const { tenantGlobalActor, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, tenantGlobales, ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, tenantGlobalSelects, herenciasUsuario } = getContext();
        const ejecutar = (endpointId: string): TenantGlobal[] => {
            const actorTenantGlobal = String(tenantGlobalActor.tenantGlobalId || '').trim();
            const actorTenantSuper = String(tenantGlobalActor.tenantSuperAdminId || '').trim();
            const actorTenantCorporativo = String(tenantGlobalActor.tenantCorporativoId || '').trim();
            const isHerenciaEndpoint = endpointId === 'perm-admin-tenant-global' ||
                PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId) ||
                endpointId === 'perm-admin-tenant-global-desactivar' ||
                endpointId === 'perm-admin-tenant-global-eliminar' ||
                endpointId === 'perm-listar-herencias';
            const expandByTree = (seedIds: string[]): Set<string> => expandTenantGlobalDescendants(tenantGlobales, seedIds);
            const scopeOptionDios = (): TenantGlobal => ({
                id: `${TENANT_SUPERADMIN_SCOPE_PREFIX}${actorTenantSuper}`,
                label: `tenantSuperAdmin (DIOS) | ${actorTenantSuper}`,
                corporativo: 'SCOPE_DIOS',
                tenantSuperAdmin: actorTenantSuper,
            });
            if (actorTenantSuper &&
                ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN.has(endpointId)) {
                const baseLista = filtrarTenantGlobalesPorJerarquiaSuperAdmin(tenantGlobales, resolveEffectiveSaParaComboTg(endpointId), tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters === true);
                /** Permisos heredados / actualizar / desactivar / eliminar: una opción por SA del jerarquía counter (misma herencia que GET). */
                if (ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA.has(endpointId) ||
                    endpointId === 'perm-listar-herencias') {
                    const saMetasVisibles = resolveSaJerarquiaMetasVisibles(endpointId);
                    if (saMetasVisibles.length > 0) {
                        const saScopeOptions: TenantGlobal[] = saMetasVisibles
                            .map((s: any) => {
                            const sid = String(s?.id || '').trim();
                            if (!sid)
                                return null;
                            return {
                                id: `${TENANT_SUPERADMIN_SCOPE_PREFIX}${sid}`,
                                label: formatSaJerarquiaOptionLabel(s),
                                corporativo: 'SCOPE_DIOS',
                                tenantSuperAdmin: sid,
                            };
                        })
                            .filter(Boolean) as TenantGlobal[];
                        const byKey = new Map<string, TenantGlobal>();
                        saScopeOptions.forEach((o) => byKey.set(o.id, o));
                        const mergedSa = Array.from(byKey.values()).sort((a, b) => String(a.tenantSuperAdmin || '').localeCompare(String(b.tenantSuperAdmin || '')));
                        return [...mergedSa, ...baseLista];
                    }
                }
                return [scopeOptionDios(), ...baseLista];
            }
            if (!isHerenciaEndpoint) {
                const esReglasGlobales = endpointId === 'tenant-crear-global-reglas' ||
                    endpointId === 'tenant-actualizar-global-reglas' ||
                    endpointId === 'tenant-desactivar-global-reglas' ||
                    endpointId === 'tenant-eliminar-global-reglas';
                if (esReglasGlobales &&
                    tenantGlobales.length === 0 &&
                    Array.isArray(tenantGlobalSelects.tenantGlobalRef) &&
                    tenantGlobalSelects.tenantGlobalRef.length > 0) {
                    /** Solo refs de selects (jerarquía): son MongoIds de TG; no anteponer opción sintética DIOS. */
                    return tenantGlobalSelects.tenantGlobalRef.map((o) => ({
                        id: o.id,
                        label: o.label,
                    })) as TenantGlobal[];
                }
                /**
                 * Reglas globales: el destino del POST/PUT es siempre un documento tenantGlobal (MongoId).
                 */
                if (esReglasGlobales) {
                    const fuente = resolveUniversoTenantGlobalesState();
                    const refs = (tenantGlobalSelects.tenantGlobalRef || []).map((o) => ({
                        id: o.id,
                        label: o.label,
                    })) as TenantGlobal[];
                    let base = fuente.filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
                    if (!base.length && refs.length) {
                        base = refs.filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
                    }
                    const tenantGlobalIdsCorporativo = actorTenantCorporativo
                        ? [
                            ...new Set(herenciasUsuario
                                .filter((h: {
                                tenantCorporativo?: {
                                    _id?: string;
                                } | string;
                                tenantGlobal?: {
                                    _id?: string;
                                } | string;
                            }) => String((typeof h?.tenantCorporativo === 'object' ? h.tenantCorporativo?._id : undefined) || h?.tenantCorporativo || '').trim() ===
                                actorTenantCorporativo)
                                .map((h: {
                                tenantGlobal?: {
                                    _id?: string;
                                } | string;
                            }) => String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim())
                                .filter(Boolean)),
                        ]
                        : undefined;
                    const actorTgJwt = actorTenantGlobal || undefined;
                    return filtrarTenantGlobalesAlcanceJwtReglasGlobales({
                        fuente: base.length ? base : fuente,
                        actorTenantSuperAdminId: actorTenantSuper || undefined,
                        actorTenantGlobalId: actorTgJwt,
                        actorTenantCorporativoId: actorTenantCorporativo || undefined,
                        saJerarquiaTieneCorporativoEnCounters: tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters === true,
                        tenantGlobalIdsCorporativo,
                    }) as TenantGlobal[];
                }
                return (() => {
                    const merged = resolveUniversoTenantGlobalesState();
                    return merged.length ? merged : tenantGlobales;
                })();
            }
            if (actorTenantGlobal) {
                // Para actualizar: TG solo puede gestionar herencias de su propio TG
                if (PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId)) {
                    const ownTg = tenantGlobales.find((t) => String(t.id || '').trim() === actorTenantGlobal);
                    return ownTg ? [ownTg] : [];
                }
                const allowed = expandByTree([actorTenantGlobal]);
                const visibles = tenantGlobales.filter((t) => allowed.has(String(t.id || '').trim()));
                return visibles.length ? visibles : tenantGlobales;
            }
            if (actorTenantCorporativo) {
                if (actorTenantGlobal) {
                    const visibles = tenantGlobales.filter((t) => String(t.id || '').trim() === actorTenantGlobal);
                    if (visibles.length)
                        return visibles;
                }
                const tgFromHerencias = new Set(herenciasUsuario
                    .filter((h: any) => String((typeof h?.tenantCorporativo === 'object' ? h.tenantCorporativo?._id : undefined) || h?.tenantCorporativo || '').trim() === actorTenantCorporativo)
                    .map((h: any) => String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim())
                    .filter(Boolean));
                const visibles = tenantGlobales.filter((t) => tgFromHerencias.has(String(t.id || '').trim()));
                return visibles.length ? visibles : tenantGlobales;
            }
            return [];
        };
        return ejecutar(...args);
    };
    const getTenantGlobalesOpcionesPorSaActualizar = (...args: Parameters<((saId: string, catalogOverride?: Record<string, any>) => TenantGlobal[])>) => {
        const { tenantGlobalesOpcionesDesdeReglasPorSa, tenantGlobalActor, tenantGlobales, tenantGlobalSelects, saJerarquiaConCorporativo } = getContext();
        const ejecutar = (saId: string, catalogOverride?: Record<string, any>): TenantGlobal[] => {
            const sa = String(saId || '').trim();
            if (!sa)
                return [];
            const fromRules = tenantGlobalesOpcionesDesdeReglasPorSa(sa, catalogOverride);
            const baseOpciones = getTenantGlobalOptions('tenant-actualizar-global-reglas').filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const mergeOpciones = (...lists: TenantGlobal[][]): TenantGlobal[] => {
                const byId = new Map<string, TenantGlobal>();
                lists.forEach((rows) => {
                    rows.forEach((t) => {
                        const id = normalizePermisoRefId(t.id);
                        if (!id)
                            return;
                        const prev = byId.get(id);
                        byId.set(id, prev ? { ...prev, ...t, id, label: prev.label || t.label } : { ...t, id });
                    });
                });
                return Array.from(byId.values());
            };
            const saPorTgId = new Map<string, string>();
            tenantGlobales.forEach((t) => {
                const id = normalizePermisoRefId(t.id);
                const tsa = String(t.tenantSuperAdmin || '').trim();
                if (id && tsa)
                    saPorTgId.set(id, tsa);
            });
            (tenantGlobalSelects.tenantGlobalRef || []).forEach((r) => {
                const id = normalizePermisoRefId(r.id);
                const tsa = String(r.meta?.tenantSuperAdmin || '').trim();
                if (id && tsa)
                    saPorTgId.set(id, tsa);
            });
            const enriquecerSa = (rows: TenantGlobal[]) => rows.map((t) => {
                const id = normalizePermisoRefId(t.id);
                if (!id)
                    return t;
                const tsa = saPorTgId.get(id);
                const normalized = { ...t, id };
                if (!tsa || t.tenantSuperAdmin)
                    return normalized;
                return { ...normalized, tenantSuperAdmin: tsa };
            }).filter((t) => Boolean(normalizePermisoRefId(t.id)));
            const universoJwt = enriquecerSa(baseOpciones);
            let filteredJerarquia = filtrarTenantGlobalesPorSaElegido(universoJwt, sa, saJerarquiaConCorporativo) as TenantGlobal[];
            if (!filteredJerarquia.length) {
                filteredJerarquia = filtrarTenantGlobalesPorSaElegido(enriquecerSa(resolveUniversoTenantGlobalesState().filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')))), sa, saJerarquiaConCorporativo) as TenantGlobal[];
            }
            /** Reglas materializadas tienen prioridad (TG real aunque falte tenantSuperAdmin en catálogo). */
            if (fromRules.length) {
                return mergeOpciones(fromRules, sa === jwtSa ? baseOpciones : filteredJerarquia);
            }
            if (sa === jwtSa)
                return baseOpciones;
            return filteredJerarquia;
        };
        return ejecutar(...args);
    };
    const getPermisosCatalog = (...args: Parameters<((endpointId: string, ruleIdOverride?: string, deltaOverride?: any) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    })>) => {
        const { getPermisosCatalogBase, tenantGlobalActor, saJerarquiaPosicion, getFieldValue, ruleCatalog, buildCatalogSelectionFromReglaGlobal } = getContext();
        const ejecutar = (endpointId: string, ruleIdOverride?: string, deltaOverride?: any) => {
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
            const propias = buildCatalogSelectionFromReglaGlobal(regla).vistas.map((id: any) => String(id));
            if (!propias.length)
                return catalogo;
            const esPropia = (id: string): boolean => propias.some((propia: string) => propia === String(id) || idsPermisoRefsCoinciden(propia, String(id)));
            return {
                ...catalogo,
                vistasCatalogo: catalogo.vistasCatalogo.filter((vista: any) => esPropia(String(vista?.id || ''))),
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
                        path: String((suite as any)?.path || ''),
                    };
                }
                const hit = collectAllNodes(suite.children || []).find((n: any) => String(n?._id || '') === id);
                if (hit) {
                    return {
                        id,
                        label: String(hit?.name || hit?.path || id),
                        path: String(hit?.path || ''),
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
            const global = extractPermisoRefIds(rule?.accionesUsu);
            const permisosDetalle = Array.isArray((rule as any)?.permisos) ? (rule as any).permisos : [];
            permisosDetalle.forEach((p: any) => {
                const vistaId = normalizePermisoRefId(p?.vistaId);
                const accionIds = extractPermisoRefIds(p?.accionId);
                if (vistaId)
                    map.set(vistaId, accionIds.length ? accionIds : global);
            });
            if (!permisosDetalle.length) {
                (Array.isArray(rule?.recurso) ? rule.recurso : []).forEach((r: any) => {
                    const vistaId = normalizePermisoRefId(r);
                    if (vistaId)
                        map.set(vistaId, global);
                });
            }
            return map;
        };
        return ejecutar(...args);
    };
    return { validarAlcanceDiosRegla, actorEsTenantSuperAdmin, actorEsTenantGlobalScope, actorEsTenantCorporativoScope, getSelectedRuleCatalogKey, getExtraVistaIdsReglaPlantillaCrear, getCatalogoVistaIdsRelacionadas, getTenantGlobalOptionsForPermUsuario, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciasUsuariosSeleccionadosParaPermUsuario, getHerenciaGlobalOpcionesParaTG, getCorporativosDelTG, getCorporativoByHerencia, labelUsuarioDesdeJerarquia, buscarNodoTenantGlobalEnArbol, endpointEsReglasGlobalesJerarquia, endpointExcluyeUsuariosSuperAdminEnTenantGlobal, rolExcluirReglasGlobales, collectUsuariosListaParaTenantGlobal, resolveReglaTechoPermUsuario, recortarSeleccionAlTechoRegla, resolverReglaParametrizadaParaTenantGlobal, getTenantCorporativoOptions, resolveEffectiveSaParaComboTg, filtrarSaMetasPorSubarbolJerarquia, resolveActiveReglasEndpointId, resolveSaJerarquiaMetasVisibles, resolveUniversoTenantGlobalesState, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar, getPermisosCatalog, resolverVistaDesdeRutasSeguridad, getPermisos, getAccionesPorVistaDesdeRegla };
}
