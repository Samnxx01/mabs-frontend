import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
/** @module Efectos de Herencias de gobernanza. */
import { ENDPOINTS } from "@/app/services/gobernanza/support/parametrosGobernanzaEndpoints";
import { type HydrateBundle } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { type Accion, type CatalogSelection, type GenericSelectOption, type HeredaGlobalOption, type SaJerarquiaMeta, type TenantCorporativoOption, type TenantGlobal, type Vista, isTenantSuperAdminScopeOption } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import type { CatalogoReglas, HerenciaGobernanza, HerenciasAsociadasPorId } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { comoLista, leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
import type { EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import React from "react";
import { useEfectoDependenciasExternas } from "./useEfectoDependenciasExternas";
const REGLAS_GLOBALES_ENDPOINT_IDS = new Set([
    'tenant-crear-global-reglas',
    'tenant-actualizar-global-reglas',
    'tenant-desactivar-global-reglas',
    'tenant-eliminar-global-reglas',
]);
/** Efecto de PrefillReglaDios: conserva dependencias y limpieza. */
export function useGobernanzaPrefillReglaDiosEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    singleFormInline: boolean;
    availableEndpoints: EndpointSpec[];
    loadingData: boolean;
    tenantGlobalSelectsLoaded: boolean;
    tenantUpdateTargets: {
        id: string;
        label: string;
        meta: {
            scope: "tenantSuperAdmin";
        };
    }[];
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>;
    tenantSuperAdminsJerarquiaCounters: SaJerarquiaMeta[];
    tenantGlobales: TenantGlobal[];
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, singleFormInline, availableEndpoints, loadingData, tenantGlobalSelectsLoaded, tenantUpdateTargets, hydrateData, tenantSuperAdminsJerarquiaCounters, tenantGlobales } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ??
                (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null) ??
                (singleFormInline ? availableEndpoints[0]?.id : null);
            if (!ep)
                return;
            const needsTenantGlobal = ENDPOINTS.find((e) => e.id === ep)?.fields.some((f) => f.name === 'tenantGlobal' || f.name === 'tenantGlobalId') ?? false;
            const needsTenantGlobalSelects = ep === 'tenant-crear-global-usuario' ||
                ep === 'tenant-crear-global-admin' ||
                ep === 'tenant-superadmin-insert-documento' ||
                ep === 'tenant-actualizar-global' ||
                ep === 'tenant-superadmin-desactivar' ||
                ep === 'tenant-superadmin-eliminar' ||
                ep === 'tenant-global-actualizar-propio';
            if (needsTenantGlobalSelects && !loadingData) {
                const needsBootstrap = !tenantGlobalSelectsLoaded ||
                    (['tenant-actualizar-global', 'tenant-superadmin-desactivar', 'tenant-superadmin-eliminar'].includes(ep) &&
                        tenantUpdateTargets.length === 0);
                if (needsBootstrap) {
                    hydrateData();
                }
                return;
            }
            const reglasEndpointsConTenantGlobal = REGLAS_GLOBALES_ENDPOINT_IDS;
            if (reglasEndpointsConTenantGlobal.has(ep) && !loadingData) {
                const reglasNeedsHydrate = singleFormInline
                    ? tenantSuperAdminsJerarquiaCounters.length === 0
                    : tenantGlobales.length === 0;
                if (reglasNeedsHydrate) {
                    void hydrateData({
                        bundles: new Set(['selectsLite', 'tenantsDestino', 'jerarquiaUsuarios']),
                    });
                    return;
                }
            }
            if (!needsTenantGlobal)
                return;
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PrefillFormularioInline: conserva dependencias y limpieza. */
export function useGobernanzaPrefillFormularioInlineEffect(getContext: () => {
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    isHerenciaAdminPrecargaEndpoint: (endpointId: string) => boolean;
    loadingData: boolean;
    tenantGlobalSelectsLoaded: boolean;
    tenantUpdateTargets: {
        id: string;
        label: string;
        meta: {
            scope: "tenantSuperAdmin";
        };
    }[];
    tenantGlobales: TenantGlobal[];
    herenciasUsuario: HerenciaGobernanza[];
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { useModuloInlineFlow, inlineModuloMenu, isHerenciaAdminPrecargaEndpoint, loadingData, tenantGlobalSelectsLoaded, tenantUpdateTargets, tenantGlobales, herenciasUsuario, hydrateData } = getContext();
        const efecto = () => {
            if (!useModuloInlineFlow)
                return;
            const ep = inlineModuloMenu.activeEndpoint;
            if (!ep)
                return;
            const needsTenantGlobalSelects = ep.id === 'tenant-crear-global-usuario' ||
                ep.id === 'tenant-crear-global-admin' ||
                ep.id === 'tenant-superadmin-insert-documento' ||
                ep.id === 'tenant-actualizar-global' ||
                ep.id === 'tenant-superadmin-desactivar' ||
                ep.id === 'tenant-superadmin-eliminar' ||
                ep.id === 'tenant-global-actualizar-propio' ||
                isHerenciaAdminPrecargaEndpoint(ep.id);
            if (needsTenantGlobalSelects && !loadingData) {
                const needsBootstrap = !tenantGlobalSelectsLoaded ||
                    (['tenant-actualizar-global', 'tenant-superadmin-desactivar', 'tenant-superadmin-eliminar'].includes(ep.id) &&
                        tenantUpdateTargets.length === 0) ||
                    (isHerenciaAdminPrecargaEndpoint(ep.id) &&
                        tenantGlobales.length === 0 &&
                        herenciasUsuario.length === 0);
                if (needsBootstrap) {
                    void hydrateData();
                }
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PrecargaHerenciaAdmin: conserva dependencias y limpieza. */
export function useGobernanzaPrecargaHerenciaAdminEffect(getContext: () => {
    resolveActiveHerenciaEndpointId: () => string | null;
    isHerenciaAdminPrecargaEndpoint: (endpointId: string) => boolean;
    loadingData: boolean;
    tenantGlobales: TenantGlobal[];
    fetchTenantGlobalesFromHerenciasJwt: () => Promise<TenantGlobal[]>;
    setTenantGlobales: React.Dispatch<React.SetStateAction<TenantGlobal[]>>;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    fetchHerenciasConReglasParaTenant: (endpointId: string, tenantGlobalId: string, opts?: {
        notify?: boolean;
        successToastReglas?: boolean;
        usuarioId?: string;
    }) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint, loadingData, tenantGlobales, fetchTenantGlobalesFromHerenciasJwt, setTenantGlobales, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setFieldValue, fetchHerenciasConReglasParaTenant } = getContext();
        const efecto = () => {
            const endpointId = resolveActiveHerenciaEndpointId();
            if (!endpointId || !isHerenciaAdminPrecargaEndpoint(endpointId))
                return;
            if (loadingData)
                return;
            if (tenantGlobales.length > 0)
                return;
            let cancelled = false;
            (async () => {
                const fallback = await fetchTenantGlobalesFromHerenciasJwt();
                if (cancelled || !fallback.length)
                    return;
                setTenantGlobales((prev) => {
                    if (prev.length)
                        return prev;
                    return fallback;
                });
                if (PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId) && fallback.length === 1) {
                    const onlyId = String(fallback[0]?.id || '').trim();
                    if (onlyId) {
                        setFieldValue(endpointId, 'tenantGlobal', onlyId);
                        fetchHerenciasConReglasParaTenant(endpointId, onlyId);
                    }
                }
            })();
            return () => {
                cancelled = true;
            };
        };
        return efecto();
    }, dependencies);
}
/** Efecto de RestaurarHerenciaAdmin: conserva dependencias y limpieza. */
export function useGobernanzaRestaurarHerenciaAdminEffect(getContext: () => {
    resolveActiveHerenciaEndpointId: () => string | null;
    isHerenciaAdminPrecargaEndpoint: (endpointId: string) => boolean;
    loadingData: boolean;
    getFieldValue: (endpointId: string, key: string) => string;
    getTenantGlobalOptions: (endpointId: string) => TenantGlobal[];
    fetchHerenciasConReglasParaTenant: (endpointId: string, tenantGlobalId: string, opts?: {
        notify?: boolean;
        successToastReglas?: boolean;
        usuarioId?: string;
    }) => void;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    setHerenciaAsociadaOptionsByEndpoint: React.Dispatch<React.SetStateAction<Record<string, GenericSelectOption[]>>>;
    setHerenciaAsociadaDataByEndpoint: React.Dispatch<React.SetStateAction<Record<string, HerenciasAsociadasPorId>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint, loadingData, getFieldValue, getTenantGlobalOptions, fetchHerenciasConReglasParaTenant, setFieldValue, setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint } = getContext();
        const efecto = () => {
            const endpointId = resolveActiveHerenciaEndpointId();
            if (!endpointId || !isHerenciaAdminPrecargaEndpoint(endpointId) || loadingData)
                return;
            const currentTenantGlobal = getFieldValue(endpointId, 'tenantGlobal').trim();
            const options = getTenantGlobalOptions(endpointId);
            const idsPermitidos = new Set(options.map((o) => String(o?.id || '').trim()).filter(Boolean));
            const seleccionValida = currentTenantGlobal && idsPermitidos.has(currentTenantGlobal);
            // Si ya hay TG / alcance SA en el formulario y sigue siendo opción válida, recargar herencias.
            // Si la lista de opciones cambió (p. ej. llegaron tenantSuperTenants del GET selects), invalidar selección obsoleta.
            if (currentTenantGlobal && seleccionValida) {
                fetchHerenciasConReglasParaTenant(endpointId, currentTenantGlobal);
                return;
            }
            if (currentTenantGlobal && !seleccionValida) {
                setFieldValue(endpointId, 'tenantGlobal', '');
                setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpointId]: [] }));
                setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpointId]: {} }));
                setFieldValue(endpointId, 'herenciaAsociada', '');
            }
            const firstTenantGlobalId = String(options?.[0]?.id || '').trim();
            if (!firstTenantGlobalId)
                return;
            setFieldValue(endpointId, 'tenantGlobal', firstTenantGlobalId);
            fetchHerenciasConReglasParaTenant(endpointId, firstTenantGlobalId);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de ActualizarHerenciaAdmin: conserva dependencias y limpieza. */
export function useGobernanzaActualizarHerenciaAdminEffect(getContext: () => {
    loadingData: boolean;
    resolveActiveHerenciaEndpointId: () => string | null;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    getFieldValue: (endpointId: string, key: string) => string;
    fetchHerenciasConReglasParaTenant: (endpointId: string, tenantGlobalId: string, opts?: {
        notify?: boolean;
        successToastReglas?: boolean;
        usuarioId?: string;
    }) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { loadingData, resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getFieldValue, fetchHerenciasConReglasParaTenant } = getContext();
        const efecto = () => {
            if (loadingData)
                return;
            const epModal = resolveActiveHerenciaEndpointId();
            if (!epModal || (epModal !== 'perm-admin-tenant-global' && !PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(epModal)))
                return;
            const tgSel = getFieldValue(epModal, 'tenantGlobal').trim();
            if (!tgSel)
                return;
            fetchHerenciasConReglasParaTenant(epModal, tgSel);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de VisibilidadHerenciaAdmin: conserva dependencias y limpieza. */
export function useGobernanzaVisibilidadHerenciaAdminEffect(getContext: () => {
    loadingData: boolean;
    resolveActiveHerenciaEndpointId: () => string | null;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    formDataRef: React.RefObject<Record<string, Record<string, string>>>;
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
        const { loadingData, resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, formDataRef, fetchHerenciasConReglasParaTenant, fetchHerenciasAsociadasByTenantGlobal } = getContext();
        const efecto = () => {
            const onVisibility = () => {
                if (document.visibilityState !== 'visible')
                    return;
                if (loadingData)
                    return;
                const epModal = resolveActiveHerenciaEndpointId();
                if (!epModal)
                    return;
                const modalHerencia = epModal === 'perm-admin-tenant-global' ||
                    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(epModal) ||
                    epModal === 'perm-admin-tenant-global-desactivar' ||
                    epModal === 'perm-admin-tenant-global-eliminar';
                if (!modalHerencia)
                    return;
                const tgSel = String(formDataRef.current[epModal]?.tenantGlobal || '').trim();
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
            document.addEventListener('visibilitychange', onVisibility);
            return () => document.removeEventListener('visibilitychange', onVisibility);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PrecargaPermisoUsuario: conserva dependencias y limpieza. */
export function useGobernanzaPrecargaPermisoUsuarioEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    actorEsTenantGlobalScope: () => boolean;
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
    getCorporativosDelTG: () => TenantCorporativoOption[];
    fetchTenantCorporativosByGlobal: (endpointId: string, tenantGlobalId: string) => Promise<void>;
    getHerenciaGlobalOpcionesParaTG: () => HeredaGlobalOption[];
    getFieldValue: (endpointId: string, key: string) => string;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, actorEsTenantGlobalScope, tenantGlobalActor, getCorporativosDelTG, fetchTenantCorporativosByGlobal, getHerenciaGlobalOpcionesParaTG, getFieldValue, setFieldValue } = getContext();
        const efecto = () => {
            const endpointId = 'perm-usuario-tenant-global';
            if (!endpointModal || endpointModal.id !== endpointId)
                return;
            if (!actorEsTenantGlobalScope())
                return;
            const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!tgId)
                return;
            // Cargar corporativos del TG si no están aún
            const corpDelTG = getCorporativosDelTG();
            if (!corpDelTG.length) {
                fetchTenantCorporativosByGlobal(endpointId, tgId);
            }
            const herenciasTG = getHerenciaGlobalOpcionesParaTG();
            const currentHereda = getFieldValue(endpointId, 'heredaGlobal').trim();
            if (currentHereda && !herenciasTG.some((h) => h.id === currentHereda)) {
                setFieldValue(endpointId, 'heredaGlobal', '');
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SincronizarHerenciaAdmin: conserva dependencias y limpieza. */
export function useGobernanzaSincronizarHerenciaAdminEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    formData: Record<string, Record<string, string>>;
    aplicarUsuariosDesdeJerarquiaRef: (endpointId: string, tgId: string) => void;
    cargarUsuariosParaEndpoint: (endpointId: string, tenantGlobalId: string) => Promise<{
        id: string;
        label: string;
    }[]>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, resolveTenantGlobalParaReglasEndpoint, formData, aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ?? (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null);
            if (!ep || (ep !== 'tenant-crear-global-reglas' && ep !== 'tenant-actualizar-global-reglas'))
                return;
            const tgSel = ep === 'tenant-actualizar-global-reglas'
                ? resolveTenantGlobalParaReglasEndpoint(ep)
                : String((formData[ep] || {}).tenantGlobal ?? '').trim();
            if (!tgSel || isTenantSuperAdminScopeOption(tgSel))
                return;
            aplicarUsuariosDesdeJerarquiaRef(ep, tgSel);
            void cargarUsuariosParaEndpoint(ep, tgSel);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SeleccionHerenciaUsuario: conserva dependencias y limpieza. */
export function useGobernanzaSeleccionHerenciaUsuarioEffect(getContext: () => {
    getFieldValue: (endpointId: string, key: string) => string;
    actorEsTenantGlobalScope: () => boolean;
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
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    cargarUsuariosParaEndpoint: (endpointId: string, tenantGlobalId: string) => Promise<{
        id: string;
        label: string;
    }[]>;
    getHeredaOptionsPermitidasPorTenantGlobal: (tenantGlobalId: string) => HeredaGlobalOption[];
    actorEsTenantSuperAdmin: () => boolean;
    tenantGlobales: TenantGlobal[];
    sincronizarContextoTenantGlobalPermUsuario: (endpointId: string, tgId: string) => Promise<void>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { getFieldValue, actorEsTenantGlobalScope, tenantGlobalActor, setFieldValue, cargarUsuariosParaEndpoint, getHeredaOptionsPermitidasPorTenantGlobal, actorEsTenantSuperAdmin, tenantGlobales, sincronizarContextoTenantGlobalPermUsuario } = getContext();
        const efecto = () => {
            const endpointId = 'perm-usuario-tenant-global';
            const currentHereda = getFieldValue(endpointId, 'heredaGlobal').trim();
            const currentTsa = getFieldValue(endpointId, 'tenantSuperAdminScope').trim();
            const currentRegla = getFieldValue(endpointId, 'reglaGlobalFallback').trim();
            if (actorEsTenantGlobalScope()) {
                const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
                const currentTg = getFieldValue(endpointId, 'tenantGlobalScope').trim();
                if (tgId && currentTg !== tgId) {
                    setFieldValue(endpointId, 'tenantGlobalScope', tgId);
                    cargarUsuariosParaEndpoint(endpointId, tgId);
                }
                const herenciasDisponibles = getHeredaOptionsPermitidasPorTenantGlobal(tgId);
                if (currentHereda && !herenciasDisponibles.some((h) => h.id === currentHereda)) {
                    setFieldValue(endpointId, 'heredaGlobal', '');
                }
                if (currentTsa)
                    setFieldValue(endpointId, 'tenantSuperAdminScope', '');
                if (currentRegla)
                    setFieldValue(endpointId, 'reglaGlobalFallback', '');
                return;
            }
            if (!actorEsTenantSuperAdmin()) {
                if (currentHereda)
                    setFieldValue(endpointId, 'heredaGlobal', '');
                if (currentTsa)
                    setFieldValue(endpointId, 'tenantGlobalScope', '');
                if (currentRegla)
                    setFieldValue(endpointId, 'reglaGlobalFallback', '');
                return;
            }
            // SuperAdmin: auto-selecciona el primer tenantGlobal disponible
            const tgOptions = tenantGlobales.map((t) => ({ id: t.id, label: t.label }));
            const resolvedTg = tgOptions.some((opt) => opt.id === currentTsa)
                ? currentTsa
                : String(tgOptions[0]?.id || '').trim();
            if (!resolvedTg)
                return;
            if (resolvedTg !== currentTsa) {
                void sincronizarContextoTenantGlobalPermUsuario(endpointId, resolvedTg);
                return;
            }
            const herenciasDisponibles = getHeredaOptionsPermitidasPorTenantGlobal(resolvedTg);
            if (herenciasDisponibles.length > 0) {
                if (currentHereda && !herenciasDisponibles.some((h) => h.id === currentHereda)) {
                    setFieldValue(endpointId, 'heredaGlobal', '');
                }
                if (currentRegla)
                    setFieldValue(endpointId, 'reglaGlobalFallback', '');
            }
            else {
                if (currentHereda)
                    setFieldValue(endpointId, 'heredaGlobal', '');
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de ScopePermisoUsuario: conserva dependencias y limpieza. */
export function useGobernanzaScopePermisoUsuarioEffect(getContext: () => {
    actorEsTenantSuperAdmin: () => boolean;
    endpointModal: EndpointSpec | null;
    formData: Record<string, Record<string, string>>;
    herenciasExistentesPorTG: Record<string, HerenciaGobernanza[]>;
    usuariosDestinoSel: Record<string, string[]>;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
    getPermisosCatalog: (endpointId: string, ruleIdOverride?: string, deltaOverride?: Record<string, unknown>) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    };
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { actorEsTenantSuperAdmin, endpointModal, formData, herenciasExistentesPorTG, usuariosDestinoSel, setFieldValue, setCatalogSelectionFor, getPermisosCatalog } = getContext();
        const efecto = () => {
            const endpointId = 'perm-usuario-tenant-global';
            if (!actorEsTenantSuperAdmin())
                return;
            if (!endpointModal || endpointModal.id !== endpointId)
                return;
            const tgId = String((formData[endpointId] || {})['tenantGlobalScope'] || '').trim();
            if (!tgId)
                return;
            const herenciasDelTG = herenciasExistentesPorTG[tgId];
            if (herenciasDelTG === undefined)
                return;
            const usuariosSel = new Set((usuariosDestinoSel[endpointId] || []).map((id) => String(id).trim()).filter(Boolean));
            if (!usuariosSel.size) {
                setFieldValue(endpointId, 'heredaGlobal', '');
                setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
                return;
            }
            const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpointId);
            const catalogVistaIds = new Set(vistasCatalogo.map((v) => v.id));
            const catalogAccionIds = new Set(accionesCatalogo.map((a) => a.id));
            const vistasSet = new Set<string>();
            const accionesSet = new Set<string>();
            herenciasDelTG
                .filter((h) => usuariosSel.has(String(leerProp(h, 'usuarioId', '_id') || h?.usuarioId || '').trim()))
                .forEach((h) => {
                comoLista(h?.vistas).forEach((v) => {
                    const id = String(leerProp(v, '_id') || v || '').trim();
                    if (id && (!catalogVistaIds.size || catalogVistaIds.has(id)))
                        vistasSet.add(id);
                });
                comoLista(h?.acciones).forEach((a) => {
                    const id = String(leerProp(a, '_id') || a || '').trim();
                    if (id && (!catalogAccionIds.size || catalogAccionIds.has(id)))
                        accionesSet.add(id);
                });
            });
            setCatalogSelectionFor(endpointId, {
                vistas: Array.from(vistasSet),
                acciones: Array.from(accionesSet),
            });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de CatalogoPermisoUsuario: conserva dependencias y limpieza. */
export function useGobernanzaCatalogoPermisoUsuarioEffect(getContext: () => {
    actorEsTenantSuperAdmin: () => boolean;
    endpointModal: EndpointSpec | null;
    formData: Record<string, Record<string, string>>;
    usuariosDestinoSel: Record<string, string[]>;
    getHerenciasUsuariosSeleccionadosParaPermUsuario: (tenantGlobalId: string) => HeredaGlobalOption[];
    getFieldValue: (endpointId: string, key: string) => string;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    herenciasUsuario: HerenciaGobernanza[];
    herenciasExistentesPorTG: Record<string, HerenciaGobernanza[]>;
    setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { actorEsTenantSuperAdmin, endpointModal, formData, usuariosDestinoSel, getHerenciasUsuariosSeleccionadosParaPermUsuario, getFieldValue, setFieldValue, herenciasUsuario, herenciasExistentesPorTG, setCatalogSelectionFor } = getContext();
        const efecto = () => {
            const endpointId = 'perm-usuario-tenant-global';
            if (!actorEsTenantSuperAdmin())
                return;
            if (!endpointModal || endpointModal.id !== endpointId)
                return;
            const tg = String((formData[endpointId] || {})['tenantGlobalScope'] || '').trim();
            if (!tg)
                return;
            if (!(usuariosDestinoSel[endpointId] || []).length)
                return;
            const opcionesUsuario = getHerenciasUsuariosSeleccionadosParaPermUsuario(tg);
            if (opcionesUsuario.length !== 1)
                return;
            const onlyId = opcionesUsuario[0].id;
            if (getFieldValue(endpointId, 'heredaGlobal').trim() === onlyId)
                return;
            setFieldValue(endpointId, 'heredaGlobal', onlyId);
            const rows = [...herenciasUsuario, ...(herenciasExistentesPorTG[tg] || [])];
            const h = rows.find((row) => String(row?.iud || row?._id || '').trim() === onlyId);
            if (h) {
                const vistasIds = comoLista(h?.vistas)
                    .map((v) => String(leerProp(v, '_id') || v || '').trim())
                    .filter(Boolean);
                const accionesIds = comoLista(h?.acciones)
                    .map((a) => String(leerProp(a, '_id') || a || '').trim())
                    .filter(Boolean);
                setCatalogSelectionFor(endpointId, { vistas: vistasIds, acciones: accionesIds });
            }
        };
        return efecto();
    }, dependencies);
}
