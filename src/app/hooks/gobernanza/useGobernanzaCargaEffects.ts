import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
/** @module Efectos de Carga de gobernanza. */
import { getCreacionUsuTenantGlobalFormulario, getCreacionUsuTenantSuperadminFormulario, getTenantTipoSincronizarJerarquiaDiffPadre } from "@/app/services/admin/parametrosGobernanzaService";
import { type SaPosicionJerarquia } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { cargarJerarquiaRecursosDesdeCounter, type DiosRecursoRow, type DiosRecursoSuiteJerarquia } from "@/app/services/gobernanza/support/diosReglaRecursosJerarquia";
import { endpointNeedsSelectsFull, endpointNeedsSelectsLite, type HydrateBundle } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { resolverNvlGeneracionMeta, type GenericSelectOption } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { tenantGlobalFormularioToFieldMap, type TenantGlobalFormularioDetalle } from "@/app/services/gobernanza/support/tenantGlobalSelectHelpers";
import { esEndpointCreacionSaDocumento } from "@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints";
import type { EndpointSection, EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { isOpaqueDocumentId } from "@/app/utils/entityPublicId";
import React from "react";
import { useEfectoDependenciasExternas } from "./useEfectoDependenciasExternas";
import { toast } from "react-toastify";
import type { CatalogoReglas, DiffPadreData } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
/** Efecto de CatalogoRef: conserva dependencias y limpieza. */
export function useGobernanzaCatalogoRefEffect(getContext: () => {
    ruleCatalogRef: React.RefObject<CatalogoReglas>;
    ruleCatalog: CatalogoReglas;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { ruleCatalogRef, ruleCatalog } = getContext();
        const efecto = () => { ruleCatalogRef.current = ruleCatalog; };
        return efecto();
    }, dependencies);
}
/** Efecto de VistasPadre: conserva dependencias y limpieza. */
export function useGobernanzaVistasPadreEffect(getContext: () => {
    saJerarquiaPosicionDropdown: SaPosicionJerarquia;
    saIdSeleccionadoActualizar: string;
    setPadreTotalVistas: React.Dispatch<React.SetStateAction<number | null>>;
    setDiffPadreData: React.Dispatch<React.SetStateAction<DiffPadreData | null>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { saJerarquiaPosicionDropdown, saIdSeleccionadoActualizar, setPadreTotalVistas, setDiffPadreData } = getContext();
        const efecto = () => {
            if (!saJerarquiaPosicionDropdown.esHijo || !saIdSeleccionadoActualizar) {
                setPadreTotalVistas(null);
                return;
            }
            getTenantTipoSincronizarJerarquiaDiffPadre(saIdSeleccionadoActualizar)
                .then((res: unknown) => {
                const data = (leerProp(res, 'data') ?? null) as DiffPadreData | null;
                if (data) {
                    setDiffPadreData(data);
                    setPadreTotalVistas(typeof data.totalRecursosPadre === 'number' ? data.totalRecursosPadre : null);
                }
            })
                .catch(() => {
                setPadreTotalVistas(null);
            });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de EndpointInicial: conserva dependencias y limpieza. */
export function useGobernanzaEndpointInicialEffect(getContext: () => {
    initialEndpointId: string | null;
    lastOpenedRouteEndpointRef: React.RefObject<string | undefined>;
    availableEndpoints: EndpointSpec[];
    setActiveSection: React.Dispatch<React.SetStateAction<EndpointSection>>;
    setEndpointModal: React.Dispatch<React.SetStateAction<EndpointSpec | null>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { initialEndpointId, lastOpenedRouteEndpointRef, availableEndpoints, setActiveSection, setEndpointModal } = getContext();
        const efecto = () => {
            const raw = initialEndpointId != null ? String(initialEndpointId).trim() : '';
            if (!raw) {
                lastOpenedRouteEndpointRef.current = undefined;
                return;
            }
            if (lastOpenedRouteEndpointRef.current === raw)
                return;
            const ep = availableEndpoints.find((e) => e.id === raw);
            if (!ep)
                return;
            lastOpenedRouteEndpointRef.current = raw;
            setActiveSection(ep.section);
            setEndpointModal(ep);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de CargaInicial: conserva dependencias y limpieza. */
export function useGobernanzaCargaInicialEffect(getContext: () => {
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { hydrateData } = getContext();
        const efecto = () => { hydrateData(); };
        return efecto();
    }, dependencies);
}
/** Efecto de CargaSelectsInline: conserva dependencias y limpieza. */
export function useGobernanzaCargaSelectsInlineEffect(getContext: () => {
    inlineModuloMenu: GobernanzaMenuSnapshot;
    hydrateBundlesLoadedRef: React.RefObject<Set<HydrateBundle>>;
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { inlineModuloMenu, hydrateBundlesLoadedRef, hydrateData } = getContext();
        const efecto = () => {
            const endpointId = String(inlineModuloMenu.activeEndpoint?.id || '').trim();
            if (!endpointId)
                return;
            if (!endpointNeedsSelectsLite(endpointId) && !endpointNeedsSelectsFull(endpointId))
                return;
            const needFull = endpointNeedsSelectsFull(endpointId);
            const bundle: HydrateBundle = needFull ? 'selects' : 'selectsLite';
            if (hydrateBundlesLoadedRef.current.has(bundle))
                return;
            void hydrateData({ bundles: new Set([bundle]) });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de JerarquiaRecursos: conserva dependencias y limpieza. */
export function useGobernanzaJerarquiaRecursosEffect(getContext: () => {
    mode: "full" | "rules" | "superAdmin" | "superAdminRules";
    diosJerarquiaLoadRef: React.RefObject<{
        promise: Promise<void> | null;
        done: boolean;
    }>;
    setDiosRecursosJerarquiaLoading: React.Dispatch<React.SetStateAction<boolean>>;
    setDiosRecursosJerarquiaTree: React.Dispatch<React.SetStateAction<DiosRecursoSuiteJerarquia[]>>;
    setDiosRecursosJerarquiaFlat: React.Dispatch<React.SetStateAction<DiosRecursoRow[]>>;
    setDiosRecursosByFormId: React.Dispatch<React.SetStateAction<Record<string, DiosRecursoRow>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { mode, diosJerarquiaLoadRef, setDiosRecursosJerarquiaLoading, setDiosRecursosJerarquiaTree, setDiosRecursosJerarquiaFlat, setDiosRecursosByFormId } = getContext();
        const efecto = () => {
            if (mode !== 'full')
                return;
            if (diosJerarquiaLoadRef.current.done)
                return;
            if (diosJerarquiaLoadRef.current.promise)
                return;
            const task = (async () => {
                try {
                    setDiosRecursosJerarquiaLoading(true);
                    const { tree, flatFormularios, byFormId } = await cargarJerarquiaRecursosDesdeCounter();
                    setDiosRecursosJerarquiaTree(tree);
                    setDiosRecursosJerarquiaFlat(flatFormularios);
                    setDiosRecursosByFormId(Object.fromEntries(byFormId.entries()));
                    diosJerarquiaLoadRef.current.done = true;
                }
                catch {
                    setDiosRecursosJerarquiaTree([]);
                    setDiosRecursosJerarquiaFlat([]);
                    setDiosRecursosByFormId({});
                }
                finally {
                    setDiosRecursosJerarquiaLoading(false);
                }
            })();
            diosJerarquiaLoadRef.current.promise = task;
            void task.finally(() => {
                diosJerarquiaLoadRef.current.promise = null;
            });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SeccionReglas: conserva dependencias y limpieza. */
export function useGobernanzaSeccionReglasEffect(getContext: () => {
    isRulesMode: boolean;
    activeSection: EndpointSection;
    setActiveSection: React.Dispatch<React.SetStateAction<EndpointSection>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { isRulesMode, activeSection, setActiveSection } = getContext();
        const efecto = () => {
            if (isRulesMode && activeSection !== 'tenant') {
                setActiveSection('tenant');
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SeccionBloqueada: conserva dependencias y limpieza. */
export function useGobernanzaSeccionBloqueadaEffect(getContext: () => {
    isRulesMode: boolean;
    lockedSection: EndpointSection | null;
    setActiveSection: React.Dispatch<React.SetStateAction<EndpointSection>>;
    initialSection: EndpointSection;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { isRulesMode, lockedSection, setActiveSection, initialSection } = getContext();
        const efecto = () => {
            if (isRulesMode)
                return;
            if (lockedSection) {
                setActiveSection(lockedSection);
                return;
            }
            setActiveSection(initialSection);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de CatalogoCorporativo: conserva dependencias y limpieza. */
export function useGobernanzaCatalogoCorporativoEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    setCatalogItemsLoaded: React.Dispatch<React.SetStateAction<boolean>>;
    loadCatalogItems: () => Promise<void>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, setCatalogItemsLoaded, loadCatalogItems } = getContext();
        const efecto = () => {
            if (endpointModal?.id === 'corp-crear-catalogo') {
                setCatalogItemsLoaded(false);
                void loadCatalogItems();
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de CorporativoAutomatico: conserva dependencias y limpieza. */
export function useGobernanzaCorporativoAutomaticoEffect(getContext: () => {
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
    saJerarquiaConCorporativo: boolean;
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    setFormData: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { tenantGlobalActor, saJerarquiaConCorporativo, tenantGlobalSelects, setFormData } = getContext();
        const efecto = () => {
            const actorEsSoloTenantGlobal = !!String(tenantGlobalActor?.tenantGlobalId || '').trim() &&
                !String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const saConJerarquiaCorporativa = saJerarquiaConCorporativo;
            const unicaOpcionCorporativa = tenantGlobalSelects.coporativo?.length === 1
                ? tenantGlobalSelects.coporativo[0]
                : null;
            const corporativoAuto = unicaOpcionCorporativa ||
                (String(tenantGlobalActor?.corporativoJerarquiaAutoId || '').trim()
                    ? {
                        id: String(tenantGlobalActor.corporativoJerarquiaAutoId).trim(),
                    }
                    : null);
            const debeAutollenarCorporativo = !!corporativoAuto &&
                (actorEsSoloTenantGlobal || (saConJerarquiaCorporativa && !!tenantGlobalActor?.tenantSuperAdminId));
            if (!debeAutollenarCorporativo)
                return;
            const endpointIds = [
                'tenant-crear-global-usuario',
                'tenant-crear-global-admin',
                'tenant-superadmin-insert-documento',
                'tenant-actualizar-global',
            ];
            const tipoTenantAutoId = String(tenantGlobalActor?.tipoTenantAutoId || '').trim();
            setFormData((prev) => {
                let changed = false;
                const next = { ...prev };
                endpointIds.forEach((endpointId) => {
                    const current = next[endpointId] || {};
                    const selectedNvl = String(current.nvlGeneracionTenant || '').trim();
                    if (!selectedNvl)
                        return;
                    const nvlOpt = (tenantGlobalSelects.nvlGeneracionTenant || []).find((opt) => opt.id === selectedNvl);
                    const { esTenantGlobal, esTenantCorporativo } = resolverNvlGeneracionMeta(nvlOpt);
                    if (!esTenantGlobal && !esTenantCorporativo)
                        return;
                    const patch: Record<string, string> = { ...current };
                    let endpointChanged = false;
                    if (corporativoAuto?.id) {
                        const targetId = corporativoAuto.id;
                        if (String(current.coporativo || '').trim() !== targetId) {
                            patch.coporativo = targetId;
                            endpointChanged = true;
                        }
                    }
                    if (tipoTenantAutoId &&
                        (esEndpointCreacionSaDocumento(endpointId) || endpointId === 'tenant-crear-global-admin') &&
                        saConJerarquiaCorporativa &&
                        String(current.tipo_tenant || '').trim() !== tipoTenantAutoId) {
                        patch.tipo_tenant = tipoTenantAutoId;
                        endpointChanged = true;
                    }
                    if (endpointChanged) {
                        next[endpointId] = patch;
                        changed = true;
                    }
                });
                return changed ? next : prev;
            });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de NivelAutomatico: conserva dependencias y limpieza. */
export function useGobernanzaNivelAutomaticoEffect(getContext: () => {
    getFieldValue: (endpointId: string, key: string) => string;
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
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { getFieldValue, tenantGlobalActor, tenantGlobalSelects, setFieldValue } = getContext();
        const efecto = () => {
            const nvlAutoSelectEndpoints = ['tenant-superadmin-insert-documento', 'tenant-crear-global-admin'];
            for (const endpointId of nvlAutoSelectEndpoints) {
                const currentNvl = getFieldValue(endpointId, 'nvlGeneracionTenant').trim();
                if (currentNvl)
                    continue;
                // NVL 0 (libre) solo se preselecciona para el rol DIOS.
                const libre = String(tenantGlobalActor?.rol || '').trim().toUpperCase() === 'DIOS'
                    ? (tenantGlobalSelects.nvlGeneracionTenant || []).find((opt) => resolverNvlGeneracionMeta(opt).esLibre)
                    : undefined;
                if (libre?.id) {
                    setFieldValue(endpointId, 'nvlGeneracionTenant', libre.id);
                }
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de TargetActualizar: conserva dependencias y limpieza. */
export function useGobernanzaTargetActualizarEffect(getContext: () => {
    formData: Record<string, Record<string, string>>;
    tenantUpdateTargets: {
        id: string;
        label: string;
        meta: {
            scope: "tenantSuperAdmin";
        };
    }[];
    setFieldValue: (endpointId: string, key: string, value: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { formData, tenantUpdateTargets, setFieldValue } = getContext();
        const efecto = () => {
            const endpointId = 'tenant-actualizar-global';
            const selectedId = String(formData?.[endpointId]?.id || '').trim();
            if (!selectedId)
                return;
            if (tenantUpdateTargets.some((opt) => opt.id === selectedId))
                return;
            setFieldValue(endpointId, 'id', '');
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PrefillActualizarTenant: conserva dependencias y limpieza. */
export function useGobernanzaPrefillActualizarTenantEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    singleFormInline: boolean;
    availableEndpoints: EndpointSpec[];
    tenantActualizarLoadedIdRef: React.RefObject<string>;
    formData: Record<string, Record<string, string>>;
    setTenantActualizarPrefillLoading: React.Dispatch<React.SetStateAction<boolean>>;
    tenantActualizarLabelsRef: React.RefObject<Partial<Record<string, string>>>;
    setFormData: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, singleFormInline, availableEndpoints, tenantActualizarLoadedIdRef, formData, setTenantActualizarPrefillLoading, tenantActualizarLabelsRef, setFormData } = getContext();
        const efecto = () => {
            const endpointId = 'tenant-actualizar-global';
            // El formulario puede estar en modal, en pestaña en línea o ser el único de la pantalla.
            const activeEndpointId = String(endpointModal?.id ??
                (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : undefined) ??
                (singleFormInline ? availableEndpoints[0]?.id : '')).trim();
            if (activeEndpointId !== endpointId) {
                tenantActualizarLoadedIdRef.current = '';
                return;
            }
            const selectedId = String(formData?.[endpointId]?.id || '').trim();
            if (!selectedId) {
                tenantActualizarLoadedIdRef.current = '';
                return;
            }
            if (!isOpaqueDocumentId(selectedId))
                return;
            if (selectedId === tenantActualizarLoadedIdRef.current)
                return;
            let cancelled = false;
            (async () => {
                setTenantActualizarPrefillLoading(true);
                try {
                    const res: {
                        data?: TenantGlobalFormularioDetalle;
                    } = await getCreacionUsuTenantSuperadminFormulario(selectedId);
                    const detalle = (res?.data ?? res) as TenantGlobalFormularioDetalle;
                    if (cancelled)
                        return;
                    tenantActualizarLabelsRef.current = detalle?.labels ?? {};
                    const fields = tenantGlobalFormularioToFieldMap(detalle);
                    tenantActualizarLoadedIdRef.current = selectedId;
                    setFormData((prev) => ({
                        ...prev,
                        [endpointId]: {
                            ...(prev[endpointId] || {}),
                            id: selectedId,
                            ...fields,
                        },
                    }));
                }
                catch (error) {
                    if (!cancelled) {
                        tenantActualizarLoadedIdRef.current = '';
                        toast.error(error instanceof Error
                            ? error.message.replace(/^\[\d+\]\s*/, '')
                            : 'No se pudo cargar los datos del tenant seleccionado.');
                    }
                }
                finally {
                    if (!cancelled)
                        setTenantActualizarPrefillLoading(false);
                }
            })();
            return () => {
                cancelled = true;
            };
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PrefillTenantPropio: conserva dependencias y limpieza. */
export function useGobernanzaPrefillTenantPropioEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    singleFormInline: boolean;
    availableEndpoints: EndpointSpec[];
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
    formData: Record<string, Record<string, string>>;
    tenantActualizarLoadedIdRef: React.RefObject<string>;
    setTenantActualizarPrefillLoading: React.Dispatch<React.SetStateAction<boolean>>;
    tenantActualizarLabelsRef: React.RefObject<Partial<Record<string, string>>>;
    setFormData: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, singleFormInline, availableEndpoints, tenantGlobalActor, formData, tenantActualizarLoadedIdRef, setTenantActualizarPrefillLoading, tenantActualizarLabelsRef, setFormData } = getContext();
        const efecto = () => {
            const endpointId = 'tenant-global-actualizar-propio';
            const activeEndpointId = String(endpointModal?.id ??
                (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : '') ??
                (singleFormInline ? availableEndpoints[0]?.id : '')).trim();
            if (activeEndpointId !== endpointId)
                return;
            const actorTenantGlobalId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            const selectedTenantGlobalId = String(formData?.[endpointId]?.id || '').trim();
            const tenantGlobalId = selectedTenantGlobalId || actorTenantGlobalId;
            if (!tenantGlobalId) {
                tenantActualizarLoadedIdRef.current = '';
                return;
            }
            const loadedKey = `${endpointId}:${tenantGlobalId}`;
            if (tenantActualizarLoadedIdRef.current === loadedKey)
                return;
            let cancelled = false;
            (async () => {
                setTenantActualizarPrefillLoading(true);
                try {
                    const res: {
                        data?: TenantGlobalFormularioDetalle;
                    } = await getCreacionUsuTenantGlobalFormulario(tenantGlobalId);
                    const detalle = (res?.data ?? res) as TenantGlobalFormularioDetalle;
                    if (cancelled)
                        return;
                    tenantActualizarLabelsRef.current = detalle?.labels ?? {};
                    tenantActualizarLoadedIdRef.current = loadedKey;
                    setFormData((prev) => ({
                        ...prev,
                        [endpointId]: {
                            ...(prev[endpointId] || {}),
                            id: tenantGlobalId,
                            ...tenantGlobalFormularioToFieldMap(detalle),
                        },
                    }));
                }
                catch (error) {
                    if (!cancelled) {
                        tenantActualizarLoadedIdRef.current = '';
                        toast.error(error instanceof Error
                            ? error.message.replace(/^\[\d+\]\s*/, '')
                            : 'No se pudieron cargar los datos de tu Tenant Global.');
                    }
                }
                finally {
                    if (!cancelled)
                        setTenantActualizarPrefillLoading(false);
                }
            })();
            return () => {
                cancelled = true;
            };
        };
        return efecto();
    }, dependencies);
}
/** Efecto de ContextoTenantEndpoint: conserva dependencias y limpieza. */
export function useGobernanzaContextoTenantEndpointEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    singleFormInline: boolean;
    availableEndpoints: EndpointSpec[];
    tenantActualizarLoadedIdRef: React.RefObject<string>;
    tenantActualizarLabelsRef: React.RefObject<Partial<Record<string, string>>>;
    setTenantActualizarPrefillLoading: React.Dispatch<React.SetStateAction<boolean>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, singleFormInline, availableEndpoints, tenantActualizarLoadedIdRef, tenantActualizarLabelsRef, setTenantActualizarPrefillLoading } = getContext();
        const efecto = () => {
            const activeEndpointId = String(endpointModal?.id ??
                (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : '') ??
                (singleFormInline ? availableEndpoints[0]?.id : '')).trim();
            if (activeEndpointId === 'tenant-actualizar-global' ||
                activeEndpointId === 'tenant-global-actualizar-propio')
                return;
            tenantActualizarLoadedIdRef.current = '';
            tenantActualizarLabelsRef.current = {};
            setTenantActualizarPrefillLoading(false);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de RefrescarHerenciasTrasCarga: conserva dependencias y limpieza. */
export function useGobernanzaRefrescarHerenciasTrasCargaEffect(getContext: () => {
    hydrateLoadingPrevRef: React.RefObject<boolean | null>;
    loadingData: boolean;
    resolveActiveHerenciaEndpointId: () => string | null;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    getFieldValue: (endpointId: string, key: string) => string;
    fetchHerenciasConReglasParaTenant: (endpointId: string, tenantGlobalId: string, opts?: {
        notify?: boolean;
        successToastReglas?: boolean;
        usuarioId?: string;
    }) => void;
    fetchHerenciasAsociadasByTenantGlobal: (endpointId: string, tenantGlobalId: string, ruleCatalogSnapshot?: CatalogoReglas | null, options?: {
        notify?: boolean;
        usuarioId?: string;
    }) => Promise<string>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { hydrateLoadingPrevRef, loadingData, resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getFieldValue, fetchHerenciasConReglasParaTenant, fetchHerenciasAsociadasByTenantGlobal } = getContext();
        const efecto = () => {
            const prev = hydrateLoadingPrevRef.current;
            hydrateLoadingPrevRef.current = loadingData;
            if (prev !== true || loadingData !== false)
                return;
            const epModal = resolveActiveHerenciaEndpointId();
            if (!epModal)
                return;
            const esModalHerenciasAdmin = epModal === 'perm-admin-tenant-global' ||
                PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(epModal) ||
                epModal === 'perm-admin-tenant-global-desactivar' ||
                epModal === 'perm-admin-tenant-global-eliminar';
            if (!esModalHerenciasAdmin)
                return;
            const tgSel = getFieldValue(epModal, 'tenantGlobal').trim();
            if (!tgSel)
                return;
            if (epModal === 'perm-admin-tenant-global' ||
                PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(epModal)) {
                fetchHerenciasConReglasParaTenant(epModal, tgSel);
            }
            else {
                void fetchHerenciasAsociadasByTenantGlobal(epModal, tgSel);
            }
        };
        return efecto();
    }, dependencies);
}
