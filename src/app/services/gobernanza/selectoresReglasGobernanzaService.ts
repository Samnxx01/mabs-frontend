import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
/** @module Seleccion y alcance de reglas sin React ni HTTP. */
import { type DiosReglaSaMeta } from "@/app/services/gobernanza/support/diosReglaAlcanceHelpers";
import { gobernanzaEntityId } from "@/app/services/gobernanza/support/gobernanzaEntityId";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { collectGobernanzaRefIds, extractPermisoRefIds, idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, normalizePermisoRefId, resolveTenantSuperAdminIdForHerenciaSelect, saIdCoincideEnRegla, toMongoIdQueryParam, type CatalogSelection, type ContextOption, type GenericSelectOption, type ReglaOption, type SaJerarquiaMeta, type TenantGlobal } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { filtrarSaJerarquiaMetaRamaDescendiente, type SaJerarquiaCounterIndice } from "@/app/services/gobernanza/support/saJerarquiaCounterFilter";
import { type PoliticaRuntime } from "@/app/services/politicasRuntimeService";
import type { EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
/** Seleccion y alcance de reglas sin React ni HTTP. */
export function crearSelectoresReglasGobernanza(getContext: () => {
    actorTieneScopeTenantSuperAdmin: boolean;
    mode: "full" | "rules" | "superAdmin" | "superAdminRules";
    actorTieneGlobal: boolean;
    actorTieneScopeTenantGlobal: boolean;
    DIOS_REGLAS_ENDPOINT_IDS: Set<string>;
    esJwtSoloTenantSuperAdmin: boolean;
    scopeJwtSaAlcanceJerarquiaValidado: boolean;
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
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    formData: Record<string, Record<string, string>>;
    contextos: ContextOption[];
    saFilterByEndpoint: Record<string, string>;
    tenantSuperAdminsJerarquiaCounters: SaJerarquiaMeta[];
    jerarquiaSaCounters: SaJerarquiaCounterIndice[];
    catalogSelection: Record<string, CatalogSelection>;
    tenantFilterByEndpoint: Record<string, string>;
    tenantGlobales: TenantGlobal[];
    reglas: ReglaOption[];
    ruleCatalog: Record<string, unknown>;
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    bulkAllMode: Record<string, boolean>;
    reglasPoliticasRuntimeSel: Record<string, string[]>;
    diosReglaTenantsSel: Record<string, string[]>;
    diosReglaUsuariosPorTenantSel: Record<string, Record<string, string[]>>;
}) {
    const endpointDisponibleParaScope = (...args: Parameters<((endpoint: EndpointSpec) => boolean)>) => {
        const { actorTieneScopeTenantSuperAdmin, mode, actorTieneGlobal, actorTieneScopeTenantGlobal } = getContext();
        const ejecutar = (endpoint: EndpointSpec) => {
            if (endpoint.actor === 'ambos')
                return true;
            if (endpoint.actor === 'tenantSuperAdmin') {
                // Crear tenant Administrador del sistema: solo ejecutable con scope tenantSuperAdmin (alineado al POST .../superAdmin/tenant/global)
                return actorTieneScopeTenantSuperAdmin;
            }
            if (endpoint.actor === 'tenantGlobal') {
                // en modo superAdmin este flujo lo ejecuta solo el DIOS (SA sin global)
                if (mode === 'superAdmin')
                    return actorTieneScopeTenantSuperAdmin && !actorTieneGlobal;
                // Alineado a crearGlobalTenantService.resolverRolEjecutorAdminGlobal: POST .../usu/tenant/global admite SA o TG.
                return actorTieneScopeTenantSuperAdmin || actorTieneScopeTenantGlobal;
            }
            return false;
        };
        return ejecutar(...args);
    };
    const diosReglasDisponibleModal = (...args: Parameters<((endpoint: EndpointSpec) => boolean)>) => {
        const { DIOS_REGLAS_ENDPOINT_IDS, esJwtSoloTenantSuperAdmin } = getContext();
        const ejecutar = (endpoint: EndpointSpec) => {
            if (!DIOS_REGLAS_ENDPOINT_IDS.has(endpoint.id))
                return endpointDisponibleParaScope(endpoint);
            return endpointDisponibleParaScope(endpoint) && esJwtSoloTenantSuperAdmin;
        };
        return ejecutar(...args);
    };
    const modoSoloLecturaReglasDios = (...args: Parameters<((_endpoint: EndpointSpec) => boolean)>) => {
        const ejecutar = (_endpoint: EndpointSpec) => false;
        return ejecutar(...args);
    };
    const diosReglaAlcanceFormularioEditable = (...args: Parameters<((_endpoint: EndpointSpec) => boolean)>) => {
        const ejecutar = (_endpoint: EndpointSpec) => true;
        return ejecutar(...args);
    };
    const puedeMostrarToolbarSincronizarDios = (...args: Parameters<((endpoint: EndpointSpec) => boolean)>) => {
        const { esJwtSoloTenantSuperAdmin, scopeJwtSaAlcanceJerarquiaValidado, tenantGlobalActor } = getContext();
        const ejecutar = (endpoint: EndpointSpec) => endpoint.id === 'tenant-crear-dios-reglas' &&
            diosReglasDisponibleModal(endpoint) &&
            esJwtSoloTenantSuperAdmin &&
            scopeJwtSaAlcanceJerarquiaValidado &&
            String(tenantGlobalActor?.rol || '').trim().toUpperCase() === 'DIOS';
        return ejecutar(...args);
    };
    const resolveActiveHerenciaEndpointId = (...args: Parameters<(() => string | null)>) => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu } = getContext();
        const ejecutar = (): string | null => {
            if (endpointModal?.id)
                return endpointModal.id;
            if (useModuloInlineFlow) {
                const inlineId = String(inlineModuloMenu.activeEndpoint?.id || '').trim();
                return inlineId || null;
            }
            return null;
        };
        return ejecutar(...args);
    };
    const isHerenciaAdminPrecargaEndpoint = (...args: Parameters<((endpointId: string) => boolean)>) => {
        const { PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS } = getContext();
        const ejecutar = (endpointId: string): boolean => endpointId === 'perm-admin-tenant-global' ||
            PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId) ||
            endpointId === 'perm-admin-tenant-global-listar' ||
            endpointId === 'perm-admin-tenant-global-desactivar' ||
            endpointId === 'perm-admin-tenant-global-eliminar' ||
            endpointId === 'perm-listar-herencias' ||
            endpointId === 'perm-usuario-tenant-global';
        return ejecutar(...args);
    };
    const snapshotHerenciaPermisos = (...args: Parameters<((row: unknown) => string)>) => {
        const ejecutar = (row: unknown): string => {
            if (!row)
                return '';
            const v = comoLista(leerProp(row, 'vistas'))
                .map((x) => String(leerProp(x, '_id') || x || '').trim())
                .filter(Boolean)
                .sort()
                .join(',');
            const a = comoLista(leerProp(row, 'acciones'))
                .map((x) => String(leerProp(x, '_id') || x || '').trim())
                .filter(Boolean)
                .sort()
                .join(',');
            return `${v}::${a}`;
        };
        return ejecutar(...args);
    };
    const getFieldValue = (...args: Parameters<((endpointId: string, key: string) => string)>) => {
        const { formData } = getContext();
        const ejecutar = (endpointId: string, key: string): string => {
            const raw: unknown = formData[endpointId]?.[key] ?? '';
            return raw !== null && typeof raw === 'object' ? gobernanzaEntityId(raw) : String(raw);
        };
        return ejecutar(...args);
    };
    const reglaCumpleContextoViewReglasGlobales = (...args: Parameters<((rule: unknown) => boolean)>) => {
        const { contextos } = getContext();
        const ejecutar = (rule: unknown): boolean => {
            if (!rule)
                return false;
            const ctxArr = comoLista(leerProp(rule, 'contextoDefi'));
            const ids: string[] = ctxArr.map((c) => String(leerProp(c, '_id') || c || '').trim()).filter(Boolean);
            if (ids.length === 0)
                return true;
            const tipos = ids.map((id) => {
                const meta = contextos.find((x) => x.id === id);
                return String(meta?.tipoContexto || '').trim().toLowerCase();
            });
            if (tipos.some((t) => t === 'view'))
                return true;
            const soloApi = tipos.length > 0 && tipos.every((t) => t === 'api');
            return !soloApi;
        };
        return ejecutar(...args);
    };
    const normalizarRolReglasGlobales = (...args: Parameters<((value: unknown) => string)>) => {
        const ejecutar = (value: unknown): string => String(value || '')
            .trim()
            .toUpperCase()
            .replace(/[\s-]+/g, '_');
        return ejecutar(...args);
    };
    const resolveRolSaReglasGlobales = (...args: Parameters<((saId?: string) => string)>) => {
        const { saFilterByEndpoint, tenantGlobalActor, tenantSuperAdminsJerarquiaCounters } = getContext();
        const ejecutar = (saId?: string): string => {
            const selectedSa = String(saId ||
                saFilterByEndpoint['tenant-actualizar-global-reglas'] ||
                tenantGlobalActor?.tenantSuperAdminId ||
                '').trim();
            if (!selectedSa)
                return '';
            // Priorizar siempre el SA elegido. Las equivalencias pueden incluir ancestros de
            // la rama y no deben convertir un SUPER ADMIN hijo en el rol DIOS de la raíz.
            const metaDirecta = tenantSuperAdminsJerarquiaCounters.find((item) => idsPermisoRefsCoinciden(String(item?.id || '').trim(), selectedSa));
            const rolDirecto = normalizarRolReglasGlobales(metaDirecta?.rolNombre);
            if (rolDirecto)
                return rolDirecto;
            const equivalentes = resolveSaIdsEquivalentes(selectedSa);
            const meta = tenantSuperAdminsJerarquiaCounters.find((item) => equivalentes.has(String(item?.id || '').trim()));
            return normalizarRolReglasGlobales(meta?.rolNombre);
        };
        return ejecutar(...args);
    };
    const permiteReglaDiosEnActualizarReglasGlobales = (...args: Parameters<((_saId?: string) => boolean)>) => {
        const { tenantGlobalActor, jerarquiaSaCounters, tenantSuperAdminsJerarquiaCounters } = getContext();
        const ejecutar = (_saId?: string): boolean => {
            const rolJwt = String(tenantGlobalActor?.rol || '').trim().toUpperCase();
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const actorCounter = jerarquiaSaCounters.find((row) => idsPermisoRefsCoinciden(String(row?.tenantSuperAdminId || ''), jwtSa));
            const actorMeta = tenantSuperAdminsJerarquiaCounters.find((row) => idsPermisoRefsCoinciden(String(row?.id || ''), jwtSa));
            const codigoPadre = actorCounter?.codigoPadre ?? actorMeta?.codigoPadre ?? undefined;
            return (rolJwt === 'DIOS' &&
                Boolean(jwtSa) &&
                tenantGlobalActor?.jwtTienePoliticaHerenciaRutas === true &&
                codigoPadre !== undefined &&
                !String(codigoPadre || '').trim());
        };
        return ejecutar(...args);
    };
    const actualizarReglasGlobalesSoloLectura = (...args: Parameters<(() => boolean)>) => {
        const ejecutar = (): boolean => false;
        return ejecutar(...args);
    };
    const consultaReglasGlobalesRamaCorporativo = (...args: Parameters<((_endpointId: string) => boolean)>) => {
        const ejecutar = (_endpointId: string): boolean => false;
        return ejecutar(...args);
    };
    const reglaEsGlobalesTenantContextoView = (...args: Parameters<((rule: unknown) => boolean)>) => {
        const ejecutar = (rule: unknown): boolean => Boolean(rule && leerProp(rule, 'securityPlatform') !== true && reglaCumpleContextoViewReglasGlobales(rule));
        return ejecutar(...args);
    };
    const resolveTenantGlobalIdFromRule = (...args: Parameters<((rule: unknown) => string)>) => {
        const ejecutar = (rule: unknown): string => {
            if (!rule)
                return '';
            const g1 = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'))[0];
            if (!g1)
                return '';
            const direct = normalizePermisoRefId(g1);
            if (direct)
                return direct;
            for (const alt of collectGobernanzaRefIds(g1)) {
                if (alt && alt !== '[object Object]')
                    return alt;
            }
            return '';
        };
        return ejecutar(...args);
    };
    const resolveTenantGlobalLabelFromRule = (...args: Parameters<((rule: unknown, tgId: string) => string)>) => {
        const ejecutar = (rule: unknown, tgId: string): string => {
            const g1 = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'))[0];
            const rol = String(leerProp(g1, 'rolesMabs', 'rol') ||
                leerProp(comoLista(leerProp(g1, 'rolesMabs'))[0], 'rol') ||
                '').trim();
            const corp = String(leerProp(g1, 'coporativo', 'razon_social') || leerProp(g1, 'coporativo', 'titulo') || '').trim();
            const base = String(leerProp(rule, 'nombre') || leerProp(rule, 'name') || leerProp(rule, 'titulo') || '').trim();
            if (rol || corp)
                return `${rol || 'TENANT'}${corp ? ` · ${corp}` : ''} · …${tgId.slice(-8)}`;
            if (base)
                return `${base} · …${tgId.slice(-8)}`;
            return tgId;
        };
        return ejecutar(...args);
    };
    const buildCatalogSelectionFromReglaGlobal = (...args: Parameters<((rule: unknown) => CatalogSelection)>) => {
        const ejecutar = (rule: unknown): CatalogSelection => {
            const vistas = new Set<string>();
            const accs = new Set<string>();
            if (!rule)
                return { vistas: [], acciones: [] };
            extractPermisoRefIds(leerProp(rule, 'recurso')).forEach((id) => vistas.add(id));
            extractPermisoRefIds(leerProp(rule, 'accionesUsu')).forEach((id) => accs.add(id));
            comoLista(leerProp(rule, 'permisos')).forEach((p) => {
                extractPermisoRefIds(leerProp(p, 'vistaId')).forEach((id) => vistas.add(id));
                extractPermisoRefIds(leerProp(p, 'accionId')).forEach((id) => accs.add(id));
            });
            return { vistas: Array.from(vistas), acciones: Array.from(accs) };
        };
        return ejecutar(...args);
    };
    const getCatalogSelection = (...args: Parameters<((endpointId: string) => CatalogSelection)>) => {
        const { catalogSelection } = getContext();
        const ejecutar = (endpointId: string): CatalogSelection => catalogSelection[endpointId] ?? { vistas: [], acciones: [] };
        return ejecutar(...args);
    };
    const resolveTenantGlobalParaReglasEndpoint = (...args: Parameters<((endpointId: string) => string)>) => {
        const { tenantFilterByEndpoint } = getContext();
        const ejecutar = (endpointId: string): string => {
            if (endpointId === 'tenant-actualizar-global-reglas' ||
                endpointId === 'tenant-desactivar-global-reglas' ||
                endpointId === 'tenant-eliminar-global-reglas') {
                return String(tenantFilterByEndpoint[endpointId] || '').trim();
            }
            const tg = getFieldValue(endpointId, 'tenantGlobal').trim();
            if (!tg || isTenantSuperAdminScopeOption(tg))
                return '';
            return tg;
        };
        return ejecutar(...args);
    };
    const resolveSaParaReglasGlobalesEndpoint = (...args: Parameters<((endpointId: string) => string)>) => {
        const { saFilterByEndpoint, tenantGlobalActor, tenantGlobales } = getContext();
        const ejecutar = (endpointId: string): string => {
            if (endpointId === 'tenant-actualizar-global-reglas') {
                const saElegido = String(saFilterByEndpoint[endpointId] || '').trim();
                if (saElegido)
                    return saElegido;
            }
            const tg = resolveTenantGlobalParaReglasEndpoint(endpointId);
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (!tg)
                return jwtSa;
            return resolveTenantSuperAdminIdForHerenciaSelect(tg, tenantGlobales, jwtSa);
        };
        return ejecutar(...args);
    };
    const endpointEsReglasGlobalesTenant = (...args: Parameters<((endpointId: string) => boolean)>) => {
        const ejecutar = (endpointId: string): boolean => endpointId === 'tenant-crear-global-reglas' || endpointId === 'tenant-actualizar-global-reglas';
        return ejecutar(...args);
    };
    const getReglasFiltradasPorTenant = (...args: Parameters<((endpointId: string) => ReglaOption[])>) => {
        const { reglas, ruleCatalog, tenantFilterByEndpoint, saFilterByEndpoint, tenantGlobalActor } = getContext();
        const ejecutar = (endpointId: string): ReglaOption[] => {
            const filtroReglasGlobalesView = endpointId === 'tenant-actualizar-global-reglas' ||
                endpointId === 'tenant-desactivar-global-reglas' ||
                endpointId === 'tenant-eliminar-global-reglas' ||
                endpointId === 'tenant-crear-global-reglas';
            let base = reglas;
            if (filtroReglasGlobalesView) {
                base = reglas.filter((r) => {
                    const rule = ruleCatalog[r.id];
                    if (endpointId === 'tenant-actualizar-global-reglas') {
                        return reglaEsActualizableEnReglasGlobalesEndpoint(rule, endpointId);
                    }
                    return reglaEsGlobalesTenantContextoView(rule);
                });
            }
            let tenantFiltro = tenantFilterByEndpoint[endpointId] || '';
            if (endpointId === 'tenant-crear-global-reglas') {
                tenantFiltro = resolveTenantGlobalParaReglasEndpoint(endpointId);
                if (!tenantFiltro)
                    return [];
            }
            if (endpointId === 'tenant-actualizar-global-reglas' ||
                endpointId === 'tenant-desactivar-global-reglas' ||
                endpointId === 'tenant-eliminar-global-reglas') {
                tenantFiltro = resolveTenantGlobalParaReglasEndpoint(endpointId);
                if (endpointId === 'tenant-actualizar-global-reglas' && !tenantFiltro) {
                    const saSel = String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
                    if (!saSel)
                        return [];
                    return base.filter((r) => {
                        const rule = ruleCatalog[r.id];
                        return Boolean(rule && saCoincideReglaAlcance(rule, saSel));
                    });
                }
            }
            if (!tenantFiltro)
                return base;
            const norm = (s: string) => String(s || '').trim().toLowerCase();
            const filtroN = norm(tenantFiltro);
            return base.filter((r) => {
                const rule = ruleCatalog[r.id];
                const tenantId = resolveTenantGlobalIdFromRule(rule);
                return tenantId && norm(tenantId) === filtroN;
            });
        };
        return ejecutar(...args);
    };
    const normTenantIdReglas = (...args: Parameters<((s: string) => string)>) => {
        const ejecutar = (s: string) => String(s || '').trim().toLowerCase();
        return ejecutar(...args);
    };
    const resolveSaIdsEquivalentes = (...args: Parameters<((saId: string) => Set<string>)>) => {
        const { tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters, ruleCatalog } = getContext();
        const ejecutar = (saId: string): Set<string> => {
            const out = new Set<string>();
            const seed = String(saId || '').trim();
            if (!seed)
                return out;
            out.add(seed);
            const mongoId = String(toMongoIdQueryParam(seed) || '').trim();
            if (mongoId)
                out.add(mongoId);
            const meta = tenantSuperAdminsJerarquiaCounters.find((m) => String(m.id) === seed);
            const counter = jerarquiaSaCounters.find((c) => String(c.tenantSuperAdminId) === seed);
            const codigo = String(meta?.codigoJerarquia || counter?.codigoJerarquia || '').trim();
            if (meta?.id)
                out.add(String(meta.id));
            if (counter?.tenantSuperAdminId)
                out.add(String(counter.tenantSuperAdminId));
            if (codigo) {
                tenantSuperAdminsJerarquiaCounters
                    .filter((m) => String(m.codigoJerarquia || '') === codigo)
                    .forEach((m) => out.add(String(m.id)));
                jerarquiaSaCounters
                    .filter((c) => String(c.codigoJerarquia || '') === codigo)
                    .forEach((c) => out.add(String(c.tenantSuperAdminId)));
            }
            const codigosEnOut = new Set<string>();
            for (const id of out) {
                const meta = tenantSuperAdminsJerarquiaCounters.find((m) => String(m.id) === id);
                if (meta?.codigoJerarquia)
                    codigosEnOut.add(String(meta.codigoJerarquia));
                const counter = jerarquiaSaCounters.find((c) => String(c.tenantSuperAdminId) === id);
                if (counter?.codigoJerarquia)
                    codigosEnOut.add(String(counter.codigoJerarquia));
            }
            for (const cod of codigosEnOut) {
                tenantSuperAdminsJerarquiaCounters
                    .filter((m) => String(m.codigoJerarquia || '') === cod)
                    .forEach((m) => out.add(String(m.id)));
                jerarquiaSaCounters
                    .filter((c) => String(c.codigoJerarquia || '') === cod)
                    .forEach((c) => out.add(String(c.tenantSuperAdminId)));
            }
            Object.values(ruleCatalog).forEach((rule) => {
                comoLista(leerProp(rule, 'generacionTenatGlobales')).forEach((g) => {
                    const gids = collectGobernanzaRefIds(g);
                    let enlaza = false;
                    for (const gid of gids) {
                        if (out.has(gid)) {
                            enlaza = true;
                            break;
                        }
                        for (const v of out) {
                            if (gid === v || idsPermisoRefsCoinciden(g, v)) {
                                enlaza = true;
                                break;
                            }
                        }
                        if (enlaza)
                            break;
                    }
                    if (!enlaza && gids.size) {
                        const counter = jerarquiaSaCounters.find((c) => gids.has(String(c.tenantSuperAdminId || '').trim()));
                        if (counter?.codigoJerarquia && codigosEnOut.has(String(counter.codigoJerarquia))) {
                            enlaza = true;
                        }
                    }
                    if (enlaza) {
                        gids.forEach((gid) => out.add(gid));
                    }
                });
            });
            return out;
        };
        return ejecutar(...args);
    };
    const saCoincideReglaAlcance = (...args: Parameters<((rule: unknown, saId: string) => boolean)>) => {
        const ejecutar = (rule: unknown, saId: string): boolean => {
            const variantes = resolveSaIdsEquivalentes(saId);
            for (const v of variantes) {
                if (saIdCoincideEnRegla(rule, v))
                    return true;
            }
            const gens = comoLista(leerProp(rule, 'generacionTenatGlobales'));
            for (const g of gens) {
                for (const gid of collectGobernanzaRefIds(g)) {
                    if (variantes.has(gid))
                        return true;
                }
            }
            return false;
        };
        return ejecutar(...args);
    };
    const resolveSaIdCanonicoParaReglas = (...args: Parameters<((saId: string) => string)>) => {
        const { tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters } = getContext();
        const ejecutar = (saId: string): string => {
            const variantes = resolveSaIdsEquivalentes(saId);
            const meta = tenantSuperAdminsJerarquiaCounters.find((m) => variantes.has(String(m.id)));
            if (meta?.id)
                return String(meta.id);
            const counter = jerarquiaSaCounters.find((c) => variantes.has(String(c.tenantSuperAdminId)));
            if (counter?.tenantSuperAdminId)
                return String(counter.tenantSuperAdminId);
            return String(saId || '').trim();
        };
        return ejecutar(...args);
    };
    const reglaSinTenantGlobalMaterializado = (...args: Parameters<((rule: unknown) => boolean)>) => {
        const ejecutar = (rule: unknown): boolean => !resolveTenantGlobalIdFromRule(rule);
        return ejecutar(...args);
    };
    const reglaEsActualizableEnReglasGlobalesEndpoint = (...args: Parameters<((rule: unknown, endpointId: string) => boolean)>) => {
        const ejecutar = (rule: unknown, endpointId: string): boolean => {
            if (!rule)
                return false;
            // La consulta de este endpoint ya viene acotada al SA exacto y validada contra
            // el alcance JWT. No excluir una regla por su contexto actual: desde este mismo
            // formulario el administrador puede corregir una referencia histórica/API a view.
            if (endpointId === 'tenant-actualizar-global-reglas')
                return true;
            return reglaCumpleContextoViewReglasGlobales(rule);
        };
        return ejecutar(...args);
    };
    const findReglaJerarquiaPorSaEnCatalogo = (...args: Parameters<((saId: string, catalog: Record<string, unknown>, endpointId?: string) => ReglaOption | undefined)>) => {
        const { reglas, ruleCatalog } = getContext();
        const ejecutar = (saId: string, catalog: Record<string, unknown>, endpointId: string = 'tenant-actualizar-global-reglas'): ReglaOption | undefined => {
            const sa = String(saId || '').trim();
            if (!sa)
                return undefined;
            const toOption = (rule: unknown, publicId: string): ReglaOption | undefined => {
                if (!rule || !reglaEsActualizableEnReglasGlobalesEndpoint(rule, endpointId))
                    return undefined;
                if (!saCoincideReglaAlcance(rule, sa))
                    return undefined;
                const rid = resolveReglaPublicId(rule) || publicId;
                const ridRaw = resolveReglaLegacyId(rule);
                const base = leerProp(rule, 'nombre') ||
                    leerProp(rule, 'name') ||
                    leerProp(rule, 'titulo') ||
                    `Regla ${ridRaw.slice(0, 8) || rid.slice(0, 8)}`;
                const rolSa = resolveRolSaReglasGlobales(sa).replace(/_/g, ' ');
                // Algunas reglas SA históricas quedaron con securityPlatform=true. En este flujo la
                // fuente de verdad es roles.rol del tenantSuperTenant seleccionado, no ese flag legado.
                const platformFlag = rolSa || (leerProp(rule, 'securityPlatform') === true ? 'DIOS' : 'TENANT');
                return { id: rid, label: `[${platformFlag}] ${base}` };
            };
            for (const r of reglas) {
                const hit = toOption(catalog[r.id] ?? ruleCatalog[r.id], r.id);
                if (hit)
                    return hit;
            }
            for (const [id, rule] of Object.entries(catalog)) {
                if (reglas.some((r) => r.id === id))
                    continue;
                const hit = toOption(rule, id);
                if (hit)
                    return hit;
            }
            // Los IDs públicos UUID del selector no siempre pueden compararse localmente con el
            // ObjectId poblado en generacionTenatGlobales. El GET ya viene acotado al alcance SA;
            // si existe una única regla del tipo correspondiente al rol real, usarla como fallback.
            const rolSa = resolveRolSaReglasGlobales(sa);
            const candidatosPorRol = Array.from(new Map(Object.values(catalog)
                .filter((rule) => Boolean(rule) &&
                reglaEsActualizableEnReglasGlobalesEndpoint(rule, endpointId))
                .map((rule): [string, unknown] => [resolveReglaLegacyId(rule), rule])).values()).filter(Boolean);
            if (candidatosPorRol.length === 1) {
                const fallback = candidatosPorRol[0];
                const rid = resolveReglaPublicId(fallback) || resolveReglaLegacyId(fallback);
                const base = leerProp(fallback, 'nombre') || leerProp(fallback, 'name') || leerProp(fallback, 'titulo') || `Regla ${resolveReglaLegacyId(fallback).slice(0, 8)}`;
                return { id: rid, label: `[${rolSa.replace(/_/g, ' ') || 'TENANT'}] ${base}` };
            }
            if (endpointId === 'tenant-actualizar-global-reglas' &&
                permiteReglaDiosEnActualizarReglasGlobales(sa)) {
                const plataforma = Object.values(catalog).find((r) => leerProp(r, 'securityPlatform') === true && saCoincideReglaAlcance(r, sa));
                if (plataforma &&
                    reglaSinTenantGlobalMaterializado(plataforma) &&
                    reglaCumpleContextoViewReglasGlobales(plataforma)) {
                    return toOption(plataforma, resolveReglaPublicId(plataforma) || resolveReglaLegacyId(plataforma));
                }
            }
            return undefined;
        };
        return ejecutar(...args);
    };
    const findReglaJerarquiaPorSa = (...args: Parameters<((saId: string, catalogOverride?: Record<string, unknown>, endpointId?: string) => ReglaOption | undefined)>) => {
        const { ruleCatalog } = getContext();
        const ejecutar = (saId: string, catalogOverride?: Record<string, unknown>, endpointId: string = 'tenant-actualizar-global-reglas'): ReglaOption | undefined => {
            const catalog = catalogOverride ?? ruleCatalog;
            return findReglaJerarquiaPorSaEnCatalogo(saId, catalog, endpointId);
        };
        return ejecutar(...args);
    };
    const findReglaTechoJerarquiaSa = (...args: Parameters<((saId: string) => unknown)>) => {
        const { ruleCatalog } = getContext();
        const ejecutar = (saId: string): unknown => {
            const sa = String(saId || '').trim();
            if (!sa)
                return undefined;
            const propia = findReglaJerarquiaPorSa(sa);
            return propia?.id ? ruleCatalog[propia.id] : undefined;
        };
        return ejecutar(...args);
    };
    const findReglaViewPorTenantGlobal = (...args: Parameters<((tenantId: string, saId?: string, catalogOverride?: Record<string, unknown>) => ReglaOption | undefined)>) => {
        const { ruleCatalog, reglas } = getContext();
        const ejecutar = (tenantId: string, saId?: string, catalogOverride?: Record<string, unknown>): ReglaOption | undefined => {
            const filtroN = normTenantIdReglas(tenantId);
            if (!filtroN)
                return undefined;
            const sa = String(saId || '').trim();
            const catalog = catalogOverride ?? ruleCatalog;
            const toOption = (rule: unknown): ReglaOption | undefined => {
                if (!rule || !reglaCumpleContextoViewReglasGlobales(rule))
                    return undefined;
                const tid = resolveTenantGlobalIdFromRule(rule);
                if (!tid || normTenantIdReglas(tid) !== filtroN)
                    return undefined;
                if (sa && !saCoincideReglaAlcance(rule, sa))
                    return undefined;
                const rid = resolveReglaPublicId(rule) || resolveReglaLegacyId(rule);
                if (!rid)
                    return undefined;
                const platformFlag = leerProp(rule, 'securityPlatform') === true ? 'DIOS' : 'TENANT';
                const base = leerProp(rule, 'nombre') || leerProp(rule, 'name') || leerProp(rule, 'titulo') || `Regla ${rid.slice(0, 8)}`;
                return { id: rid, label: `[${platformFlag}] ${base}` };
            };
            for (const r of reglas) {
                const hit = toOption(catalog[r.id] ?? ruleCatalog[r.id]);
                if (hit)
                    return hit;
            }
            for (const rule of Object.values(catalog)) {
                const hit = toOption(rule);
                if (hit)
                    return hit;
            }
            if (!sa)
                return undefined;
            return reglas.map((r) => toOption(catalog[r.id] ?? ruleCatalog[r.id])).find(Boolean);
        };
        return ejecutar(...args);
    };
    const tenantGlobalesOpcionesDesdeReglasPorSa = (...args: Parameters<((saId: string, catalogOverride?: Record<string, unknown>) => TenantGlobal[])>) => {
        const { ruleCatalog, tenantGlobales, tenantGlobalSelects } = getContext();
        const ejecutar = (saId: string, catalogOverride?: Record<string, unknown>): TenantGlobal[] => {
            const sa = String(saId || '').trim();
            if (!sa)
                return [];
            const catalog = catalogOverride ?? ruleCatalog;
            const byId = new Map<string, TenantGlobal>();
            const seenRuleKeys = new Set<string>();
            Object.values(catalog).forEach((rule) => {
                const ruleKey = String(leerProp(rule, 'rid') || leerProp(rule, '_id') || leerProp(rule, 'iud') || '').trim();
                if (ruleKey && seenRuleKeys.has(ruleKey))
                    return;
                if (ruleKey)
                    seenRuleKeys.add(ruleKey);
                if (!saCoincideReglaAlcance(rule, sa))
                    return;
                if (!reglaEsGlobalesTenantContextoView(rule))
                    return;
                const tgId = resolveTenantGlobalIdFromRule(rule);
                if (!tgId)
                    return;
                const fromState = tenantGlobales.find((t) => String(t.id || '').trim() === tgId);
                const fromRef = (tenantGlobalSelects.tenantGlobalRef || []).find((r) => String(r.id || '').trim() === tgId);
                byId.set(tgId, fromState ||
                    (fromRef
                        ? {
                            id: tgId,
                            label: String(fromRef.label || tgId),
                            tenantSuperAdmin: sa,
                        }
                        : {
                            id: tgId,
                            label: resolveTenantGlobalLabelFromRule(rule, tgId),
                            tenantSuperAdmin: sa,
                        }));
            });
            return Array.from(byId.values());
        };
        return ejecutar(...args);
    };
    const getBulkAllMode = (...args: Parameters<((endpointId: string) => boolean)>) => {
        const { bulkAllMode } = getContext();
        const ejecutar = (endpointId: string): boolean => !!bulkAllMode[endpointId];
        return ejecutar(...args);
    };
    const politicaRuntimeId = (...args: Parameters<((politica: PoliticaRuntime) => string)>) => {
        const ejecutar = (politica: PoliticaRuntime): string => gobernanzaEntityId(politica);
        return ejecutar(...args);
    };
    const politicaRuntimeLabel = (...args: Parameters<((politica: PoliticaRuntime) => string)>) => {
        const ejecutar = (politica: PoliticaRuntime): string => {
            const codigo = String(politica.codigo || '').trim();
            const dominio = String(politica.dominio || '').trim();
            const tipo = String(politica.tipo || '').trim();
            return [codigo, dominio, tipo].filter(Boolean).join(' · ') || politicaRuntimeId(politica);
        };
        return ejecutar(...args);
    };
    const parsePoliticasRuntimeIdsFromRule = (...args: Parameters<((rule: Record<string, unknown> | null | undefined) => string[])>) => {
        const ejecutar = (rule: Record<string, unknown> | null | undefined): string[] => {
            const lista = Array.isArray(rule?.politicasRuntimeIds) ? rule.politicasRuntimeIds : [];
            return lista
                .map((item) => {
                if (typeof item === 'string')
                    return gobernanzaEntityId(item).trim();
                if (item && typeof item === 'object') {
                    return gobernanzaEntityId(item as {
                        iud?: string;
                        _id?: string;
                    }).trim();
                }
                return '';
            })
                .filter(Boolean);
        };
        return ejecutar(...args);
    };
    const appendPoliticasRuntimeIdsToBody = (...args: Parameters<((endpointId: string, body: Record<string, unknown>) => void)>) => {
        const ejecutar = (endpointId: string, body: Record<string, unknown>) => {
            const ids = getReglasPoliticasRuntimeSel(endpointId)
                .map((id) => gobernanzaEntityId(id))
                .filter(Boolean);
            body.politicasRuntimeIds = ids;
        };
        return ejecutar(...args);
    };
    const getReglasPoliticasRuntimeSel = (...args: Parameters<((endpointId: string) => string[])>) => {
        const { reglasPoliticasRuntimeSel } = getContext();
        const ejecutar = (endpointId: string): string[] => (reglasPoliticasRuntimeSel[endpointId] ?? []);
        return ejecutar(...args);
    };
    const getDiosReglaTenantsSel = (...args: Parameters<((endpointId: string) => string[])>) => {
        const { diosReglaTenantsSel } = getContext();
        const ejecutar = (endpointId: string): string[] => diosReglaTenantsSel[endpointId] ?? [];
        return ejecutar(...args);
    };
    const getDiosReglaUsuariosPorTenantSel = (...args: Parameters<((endpointId: string) => Record<string, string[]>)>) => {
        const { diosReglaUsuariosPorTenantSel } = getContext();
        const ejecutar = (endpointId: string): Record<string, string[]> => (diosReglaUsuariosPorTenantSel[endpointId] ?? {});
        return ejecutar(...args);
    };
    const resolveDiosReglaSaMetasVisibles = (...args: Parameters<(() => SaJerarquiaMeta[])>) => {
        const { tenantGlobalActor, jerarquiaSaCounters, tenantSuperAdminsJerarquiaCounters } = getContext();
        const ejecutar = (): SaJerarquiaMeta[] => {
            const anclaSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (!anclaSa)
                return [];
            if (!jerarquiaSaCounters.length) {
                return tenantSuperAdminsJerarquiaCounters.filter((m) => String(m?.id || '').trim() === anclaSa);
            }
            return filtrarSaJerarquiaMetaRamaDescendiente(tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters, anclaSa);
        };
        return ejecutar(...args);
    };
    const buildDiosReglaSaMetasMap = (...args: Parameters<(() => Map<string, DiosReglaSaMeta>)>) => {
        const { jerarquiaSaCounters, tenantGlobalActor, tenantSuperAdminsJerarquiaCounters } = getContext();
        const ejecutar = (): Map<string, DiosReglaSaMeta> => {
            const counterBySa = new Map(jerarquiaSaCounters.map((r) => [String(r.tenantSuperAdminId || '').trim(), r]));
            const m = new Map<string, DiosReglaSaMeta>();
            resolveDiosReglaSaMetasVisibles().forEach((s) => {
                const id = String(s?.id || '').trim();
                if (!id)
                    return;
                const counter = counterBySa.get(id);
                m.set(id, {
                    ...(s as DiosReglaSaMeta),
                    codigoJerarquia: s.codigoJerarquia || counter?.codigoJerarquia || null,
                    nvlGeneracionTenantId: (s as DiosReglaSaMeta).nvlGeneracionTenantId ??
                        (s as SaJerarquiaMeta).nvlGeneracionTenantId ??
                        null,
                    securityPlatform: typeof (s as DiosReglaSaMeta).securityPlatform === 'boolean'
                        ? (s as DiosReglaSaMeta).securityPlatform
                        : typeof (s as SaJerarquiaMeta).securityPlatform === 'boolean'
                            ? (s as SaJerarquiaMeta).securityPlatform
                            : undefined,
                });
            });
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (jwtSa && !m.has(jwtSa)) {
                const counter = counterBySa.get(jwtSa);
                const fromList = tenantSuperAdminsJerarquiaCounters.find((x) => String(x?.id) === jwtSa);
                m.set(jwtSa, {
                    id: jwtSa,
                    ...(fromList as DiosReglaSaMeta | undefined),
                    codigoJerarquia: fromList?.codigoJerarquia || counter?.codigoJerarquia || null,
                    rolNombre: fromList?.rolNombre ?? null,
                    coporativoNombre: fromList?.coporativoNombre ?? null,
                });
            }
            return m;
        };
        return ejecutar(...args);
    };
    return { endpointDisponibleParaScope, diosReglasDisponibleModal, modoSoloLecturaReglasDios, diosReglaAlcanceFormularioEditable, puedeMostrarToolbarSincronizarDios, resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint, snapshotHerenciaPermisos, getFieldValue, reglaCumpleContextoViewReglasGlobales, normalizarRolReglasGlobales, resolveRolSaReglasGlobales, permiteReglaDiosEnActualizarReglasGlobales, actualizarReglasGlobalesSoloLectura, consultaReglasGlobalesRamaCorporativo, reglaEsGlobalesTenantContextoView, resolveTenantGlobalIdFromRule, resolveTenantGlobalLabelFromRule, buildCatalogSelectionFromReglaGlobal, getCatalogSelection, resolveTenantGlobalParaReglasEndpoint, resolveSaParaReglasGlobalesEndpoint, endpointEsReglasGlobalesTenant, getReglasFiltradasPorTenant, normTenantIdReglas, resolveSaIdsEquivalentes, saCoincideReglaAlcance, resolveSaIdCanonicoParaReglas, reglaSinTenantGlobalMaterializado, reglaEsActualizableEnReglasGlobalesEndpoint, findReglaJerarquiaPorSaEnCatalogo, findReglaJerarquiaPorSa, findReglaTechoJerarquiaSa, findReglaViewPorTenantGlobal, tenantGlobalesOpcionesDesdeReglasPorSa, getBulkAllMode, politicaRuntimeId, politicaRuntimeLabel, parsePoliticasRuntimeIdsFromRule, appendPoliticasRuntimeIdsToBody, getReglasPoliticasRuntimeSel, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, resolveDiosReglaSaMetasVisibles, buildDiosReglaSaMetasMap };
}
