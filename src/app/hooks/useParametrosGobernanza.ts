/** @module Estado y coordinacion de gobernanza. Los selectores de dominio viven en services/gobernanza. */
import { crearSincronizacionGobernanza } from "@/app/hooks/gobernanza/crearSincronizacionGobernanza";
import { crearContextoDiferido } from "@/app/utils/contextoDiferido";
import { crearCargaGobernanza } from "@/app/hooks/gobernanza/crearCargaGobernanza";
import { crearFormulariosGobernanza } from "@/app/hooks/gobernanza/crearFormulariosGobernanza";
import { crearHerenciasGobernanza } from "@/app/hooks/gobernanza/crearHerenciasGobernanza";
import { runEndpointLogic } from "@/app/hooks/gobernanza/support/runEndpointLogic";
import { useGobernanzaCargaInicialEffect, useGobernanzaCargaSelectsInlineEffect, useGobernanzaCatalogoCorporativoEffect, useGobernanzaContextoTenantEndpointEffect, useGobernanzaCorporativoAutomaticoEffect, useGobernanzaEndpointInicialEffect, useGobernanzaJerarquiaRecursosEffect, useGobernanzaNivelAutomaticoEffect, useGobernanzaPrefillActualizarTenantEffect, useGobernanzaPrefillTenantPropioEffect, useGobernanzaRefrescarHerenciasTrasCargaEffect, useGobernanzaSeccionBloqueadaEffect, useGobernanzaSeccionReglasEffect, useGobernanzaTargetActualizarEffect } from "@/app/hooks/gobernanza/useGobernanzaCargaEffects";
import { useGobernanzaRealtime } from "@/app/realtime/useGobernanzaRealtime";
import { conGuardiaRedireccion } from "@/app/router/redireccionRutasGuard";
import { crearSelectoresPermisosGobernanza } from "@/app/services/gobernanza/selectoresPermisosGobernanzaService";
import { crearSelectoresReglasGobernanza } from "@/app/services/gobernanza/selectoresReglasGobernanzaService";
import { gobernanzaEntityId } from "@/app/services/gobernanza/support/gobernanzaEntityId";
import { invalidarReglasCache, invalidarSelectsGobernanzaCache, type HydrateBundle } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { normalizePermisoRefId, type CatalogSelection, type PermisoItem } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { resolveDominioTenatPorSa } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { computePermisosCatalog } from "@/app/services/gobernanza/support/permisosCatalogLogic";
import type { EndpointSpec, ParametrosGobernanzaProps, RunEndpointOpts } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useVistaGobernanzaDerivada } from "@/app/hooks/gobernanza/parametros/useVistaGobernanzaDerivada";
import { useEstadoPantallaGobernanza } from "@/app/hooks/gobernanza/parametros/useEstadoPantallaGobernanza";
import { useEstadoTenantsGobernanza } from "@/app/hooks/gobernanza/parametros/useEstadoTenantsGobernanza";
import { useEstadoHerenciasGobernanza } from "@/app/hooks/gobernanza/parametros/useEstadoHerenciasGobernanza";
import { useEstadoReglasGobernanza } from "@/app/hooks/gobernanza/parametros/useEstadoReglasGobernanza";
import { useEstadoRecursosGobernanza } from "@/app/hooks/gobernanza/parametros/useEstadoRecursosGobernanza";
import { useCatalogoCorporativoGobernanza } from "@/app/hooks/gobernanza/parametros/useCatalogoCorporativoGobernanza";
import { useAlcanceActorGobernanza } from "@/app/hooks/gobernanza/parametros/useAlcanceActorGobernanza";
import { useEndpointsGobernanza } from "@/app/hooks/gobernanza/parametros/useEndpointsGobernanza";
import { useModuloInlineGobernanza } from "@/app/hooks/gobernanza/parametros/useModuloInlineGobernanza";
import { crearSincronizacionPermUsuario } from "@/app/hooks/gobernanza/parametros/crearSincronizacionPermUsuario";
import { crearCatalogoReglaFormulario } from "@/app/hooks/gobernanza/parametros/crearCatalogoReglaFormulario";
import { useReglaDiosGobernanza } from "@/app/hooks/gobernanza/parametros/useReglaDiosGobernanza";
import { crearSeleccionReglasGobernanza } from "@/app/hooks/gobernanza/parametros/crearSeleccionReglasGobernanza";
import { useEfectosReglasGobernanza } from "@/app/hooks/gobernanza/parametros/useEfectosReglasGobernanza";
import { useEfectosPrefillGobernanza } from "@/app/hooks/gobernanza/parametros/useEfectosPrefillGobernanza";
/**
 * Estado, efectos y acciones de la pantalla Parámetros de Gobernanza. Compone las piezas de
 * `gobernanza/parametros/` en un orden fijo, porque de él depende el orden de los efectos.
 */
export function useParametrosGobernanza({ mode = 'full', initialSection = 'tenant', lockedSection = null, allowedEndpointIds, initialEndpointId = null, syncRouteWithEndpoint = false, onRouteEndpointClear, cardDesignQueryParam = 'diseno', enableCardDesignEditor = true, inlineModuloConfig: inlineModuloConfigProp = null, inlineModuloSlug, shellVariant = 'full', menuPath: menuPathProp, preferredActionId: preferredActionIdProp = null, operacionesHub = false, tipoSection: tipoSectionProp = null, singleFormInline = false, }: ParametrosGobernanzaProps) {
    const {
        parametrizacionUiSets, HIDDEN_ENDPOINT_IDS, RULES_ENDPOINT_IDS, SUPERADMIN_RULES_ENDPOINT_IDS,
        DIOS_REGLAS_ENDPOINT_IDS, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA,
        resolvedMenuPath, effectiveOperacionesHub, effectiveTipoSection, preferredActionId, isRulesMode,
        compactShell, initialResolvedSection,
    } = useVistaGobernanzaDerivada({
        menuPathProp, operacionesHub, tipoSectionProp, lockedSection, preferredActionIdProp, mode,
        allowedEndpointIds, inlineModuloSlug, shellVariant, initialSection,
    });
    const {
        activeSection, setActiveSection, searchParams, setSearchParams, endpointModal, setEndpointModal,
        cardDesignById, updateCardDesignForEndpoint, endpointSearch, setEndpointSearch, reglasSearch,
        setReglasSearch, vistaSearchByEndpoint, setVistaSearchByEndpoint, reglasTenantFilter,
        setReglasTenantFilter, loadingData, setLoadingData, realtimeSyncing, setRealtimeSyncing,
        realtimeConnected, running, setRunning, result, setResult, resultData, setResultData, formData,
        setFormData, formDataRef, permisoData, setPermisoData,
    } = useEstadoPantallaGobernanza({
        initialResolvedSection,
    });
    const {
        tenantGlobales, setTenantGlobales, tenantSuperAdminsJerarquiaCounters,
        setTenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters, setJerarquiaSaCounters,
        tenantCorporativos, setTenantCorporativos, tenantGlobalSelects, setTenantGlobalSelects,
        tenantActualizarPrefillLoading, setTenantActualizarPrefillLoading, tenantActualizarLoadedIdRef,
        tenantActualizarLabelsRef, tenantGlobalActor, setTenantGlobalActor, setTenantGlobalSelectsDebug,
        tenantCorpLoadingByEndpoint, setTenantCorpLoadingByEndpoint, tenantCorpErrorByEndpoint,
        setTenantCorpErrorByEndpoint,
    } = useEstadoTenantsGobernanza();
    const {
        diffPadreData, setDiffPadreData, showDiffPadreModal, setShowDiffPadreModal, diffPoliticasSel,
        setDiffPoliticasSel, diffVistasSel, setDiffVistasSel, aplicandoDiffPadre, setAplicandoDiffPadre,
        herenciasUsuario, setHerenciasUsuario, herenciasExistentesPorTG, setHerenciasExistentesPorTG,
        herenciasPorUsuario, setHerenciasPorUsuario, loadingHerenciasPorUsuario,
        setLoadingHerenciasPorUsuario, herenciaAsociadaOptionsByEndpoint,
        setHerenciaAsociadaOptionsByEndpoint, herenciaAsociadaDataByEndpoint,
        setHerenciaAsociadaDataByEndpoint, vistasDesactivarSeleccion, setVistasDesactivarSeleccion,
        syncInfoByEndpoint, setSyncInfoByEndpoint, syncRunningByEndpoint, setSyncRunningByEndpoint,
        herenciaDetalle, setHerenciaDetalle, reglasHerenciaSyncReport, setReglasHerenciaSyncReport,
        reglasHerenciaSyncBusy, setReglasHerenciaSyncBusy, crearReglasJerarquiaSyncing,
        setCrearReglasJerarquiaSyncing, usuariosDestinoSel, setUsuariosDestinoSel, usuariosDisponibles,
        setUsuariosDisponibles, loadingUsuarios, setLoadingUsuarios, deltaByEndpoint, setDeltaByEndpoint,
        loadingDeltaByEndpoint, setLoadingDeltaByEndpoint, tenantFilterByEndpoint, setTenantFilterByEndpoint,
        saFilterByEndpoint, setSaFilterByEndpoint,
    } = useEstadoHerenciasGobernanza();
    const {
        vistas, setVistas, acciones, setAcciones, reglas, setReglas, contextos, setContextos, ruleCatalog,
        setRuleCatalog, ruleCatalogRef, setDominioPlataformaSistema, dominioPorSaMap,
        ruleCatalogPermisosDigest, heredaGlobalOptions, setHeredaGlobalOptions, heredaGlobalScopeById,
        setHeredaGlobalScopeById, catalogSelection, setCatalogSelection, diosReglaAccionesSeleccion,
        setDiosReglaAccionesSeleccion, reglaDiosAplicadaRef, reglaUsuarioAplicadaRef,
        diosReglaRecursosSeleccion, setDiosReglaRecursosSeleccion, diosReglaTenantsSel,
        setDiosReglaTenantsSel, diosReglaUsuariosPorTenantSel, setDiosReglaUsuariosPorTenantSel,
        politicasRuntimeCatalog, setPoliticasRuntimeCatalog, reglasPoliticasRuntimeSel,
        setReglasPoliticasRuntimeSel, bulkAllMode, setBulkAllMode,
    } = useEstadoReglasGobernanza({
        tenantSuperAdminsJerarquiaCounters,
    });
    const {
        rutasJerarquia, setRutasJerarquia, diosRecursosJerarquiaTree, setDiosRecursosJerarquiaTree,
        diosRecursosJerarquiaFlat, setDiosRecursosJerarquiaFlat, diosRecursosJerarquiaLoading,
        setDiosRecursosJerarquiaLoading, diosRecursosByFormId, setDiosRecursosByFormId, suiteSelByEndpoint,
        setSuiteSelByEndpoint, expandedModulos, setExpandedModulos, jerarquiaUsuariosRef,
        hydrateLoadingPrevRef, hydrateSessionRef, HYDRATE_DEDUPE_MS, diosJerarquiaLoadRef,
        hydrateBundlesLoadedRef, hydrateDeferredRef,
    } = useEstadoRecursosGobernanza();
    const {
        catalogSeedRunning, catalogItems, catalogItemsLoaded, setCatalogItemsLoaded, loadCatalogItems,
        handleCatalogSeedDefaults,
    } = useCatalogoCorporativoGobernanza();
    const {
        actorTieneScopeTenantSuperAdmin, actorTieneGlobal, actorTieneScopeTenantGlobal,
        tenantGlobalSelectsLoaded, tenantUpdateTargets, esJwtSoloTenantSuperAdmin,
        saJerarquiaTieneCorporativoEnCountersEfectivo, saJerarquiaConCorporativo, saJerarquiaPosicion,
        saJerarquiaPosicionDropdown, padreTotalVistas, saPuedeSincronizarJerarquia,
        scopeJwtSaAlcanceJerarquiaValidado, diosReglaDiosExecuteDisabledReason,
        diosReglaDiosExecuteButtonClassName, gobernanzaCapabilityContext,
    } = useAlcanceActorGobernanza({
        tenantGlobalActor, tenantGlobalSelects, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters,
        saFilterByEndpoint, setDiffPadreData, mode, parametrizacionUiSets,
    });
    const { endpointDisponibleParaScope, diosReglasDisponibleModal, modoSoloLecturaReglasDios, diosReglaAlcanceFormularioEditable, puedeMostrarToolbarSincronizarDios, resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint, snapshotHerenciaPermisos, getFieldValue, resolveRolSaReglasGlobales, permiteReglaDiosEnActualizarReglasGlobales, actualizarReglasGlobalesSoloLectura, consultaReglasGlobalesRamaCorporativo, resolveTenantGlobalIdFromRule, buildCatalogSelectionFromReglaGlobal, getCatalogSelection, resolveTenantGlobalParaReglasEndpoint, resolveSaParaReglasGlobalesEndpoint, endpointEsReglasGlobalesTenant, getReglasFiltradasPorTenant, normTenantIdReglas, resolveSaIdsEquivalentes, resolveSaIdCanonicoParaReglas, reglaSinTenantGlobalMaterializado, findReglaJerarquiaPorSa, findReglaTechoJerarquiaSa, findReglaViewPorTenantGlobal, tenantGlobalesOpcionesDesdeReglasPorSa, getBulkAllMode, politicaRuntimeId, politicaRuntimeLabel, parsePoliticasRuntimeIdsFromRule, appendPoliticasRuntimeIdsToBody, getReglasPoliticasRuntimeSel, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, buildDiosReglaSaMetasMap } = crearSelectoresReglasGobernanza(crearContextoDiferido({ actorTieneScopeTenantSuperAdmin: () => actorTieneScopeTenantSuperAdmin, mode: () => mode, actorTieneGlobal: () => actorTieneGlobal, actorTieneScopeTenantGlobal: () => actorTieneScopeTenantGlobal, DIOS_REGLAS_ENDPOINT_IDS: () => DIOS_REGLAS_ENDPOINT_IDS, esJwtSoloTenantSuperAdmin: () => esJwtSoloTenantSuperAdmin, scopeJwtSaAlcanceJerarquiaValidado: () => scopeJwtSaAlcanceJerarquiaValidado, tenantGlobalActor: () => tenantGlobalActor, endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, formData: () => formData, contextos: () => contextos, saFilterByEndpoint: () => saFilterByEndpoint, tenantSuperAdminsJerarquiaCounters: () => tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters: () => jerarquiaSaCounters, catalogSelection: () => catalogSelection, tenantFilterByEndpoint: () => tenantFilterByEndpoint, tenantGlobales: () => tenantGlobales, reglas: () => reglas, ruleCatalog: () => ruleCatalog, tenantGlobalSelects: () => tenantGlobalSelects, bulkAllMode: () => bulkAllMode, reglasPoliticasRuntimeSel: () => reglasPoliticasRuntimeSel, diosReglaTenantsSel: () => diosReglaTenantsSel, diosReglaUsuariosPorTenantSel: () => diosReglaUsuariosPorTenantSel }));
    const {
        availableEndpoints, sectionCounts, endpointsBySection, endpointNavItems, designRouteEndpoint,
        clearDesignRoute, lastOpenedRouteEndpointRef,
    } = useEndpointsGobernanza({
        mode, allowedEndpointIds, isRulesMode, RULES_ENDPOINT_IDS, SUPERADMIN_RULES_ENDPOINT_IDS,
        HIDDEN_ENDPOINT_IDS, parametrizacionUiSets, tenantGlobalActor, activeSection, endpointSearch,
        searchParams, cardDesignQueryParam, setSearchParams,
    });
    const {
        inlineModuloResolved, useModuloInlineFlow, esModuloPoliticaBypass, esModuloPoliticasRuntime,
        esModuloPoliticaEspecial, inlineModuloMenu, resolveAccionMenuDesdeEndpointTab,
        resolveEndpointInlineDesdeMenu, esFormularioHojaPublicado, inlineModuloValidacion,
        inlineModuloEndpointIds,
    } = useModuloInlineGobernanza({
        inlineModuloConfigProp, inlineModuloSlug, mode, allowedEndpointIds, lockedSection, isRulesMode,
        activeSection, resolvedMenuPath, preferredActionId, effectiveOperacionesHub, effectiveTipoSection,
    });
    useGobernanzaEndpointInicialEffect(crearContextoDiferido({ initialEndpointId: () => initialEndpointId, lastOpenedRouteEndpointRef: () => lastOpenedRouteEndpointRef, availableEndpoints: () => availableEndpoints, setActiveSection: () => setActiveSection, setEndpointModal: () => setEndpointModal }), [initialEndpointId, availableEndpoints]);
    const { hydrateData } = crearCargaGobernanza(crearContextoDiferido({ hydrateSessionRef: () => hydrateSessionRef, HYDRATE_DEDUPE_MS: () => HYDRATE_DEDUPE_MS, setLoadingData: () => setLoadingData, inlineModuloMenu: () => inlineModuloMenu, endpointModal: () => endpointModal, preferredActionId: () => preferredActionId, initialEndpointId: () => initialEndpointId, mode: () => mode, activeSection: () => activeSection, isRulesMode: () => isRulesMode, effectiveOperacionesHub: () => effectiveOperacionesHub, hydrateBundlesLoadedRef: () => hydrateBundlesLoadedRef, setTenantGlobalActor: () => setTenantGlobalActor, setTenantGlobalSelects: () => setTenantGlobalSelects, setTenantGlobalSelectsDebug: () => setTenantGlobalSelectsDebug, setTenantSuperAdminsJerarquiaCounters: () => setTenantSuperAdminsJerarquiaCounters, setJerarquiaSaCounters: () => setJerarquiaSaCounters, jerarquiaUsuariosRef: () => jerarquiaUsuariosRef, setTenantGlobales: () => setTenantGlobales, setTenantCorporativos: () => setTenantCorporativos, setVistas: () => setVistas, setAcciones: () => setAcciones, setHerenciasUsuario: () => setHerenciasUsuario, setDominioPlataformaSistema: () => setDominioPlataformaSistema, setReglas: () => setReglas, setRuleCatalog: () => setRuleCatalog, setContextos: () => setContextos, setHeredaGlobalOptions: () => setHeredaGlobalOptions, setHeredaGlobalScopeById: () => setHeredaGlobalScopeById, setRutasJerarquia: () => setRutasJerarquia, hydrateDeferredRef: () => hydrateDeferredRef }));
    useGobernanzaCargaInicialEffect(crearContextoDiferido({ hydrateData: () => hydrateData }), []);
    useGobernanzaRealtime(async (evento) => {
        const scopes = new Set(evento?.scopes || []);
        const bundles = new Set<HydrateBundle>();
        if (scopes.has('reglas')) {
            invalidarReglasCache();
            bundles.add('reglas');
        }
        if (scopes.has('herencias'))
            bundles.add('herencias');
        if (scopes.has('vistas'))
            bundles.add('vistas');
        if (scopes.has('acciones'))
            bundles.add('acciones');
        if (scopes.has('selects')) {
            invalidarSelectsGobernanzaCache();
            bundles.add('selects');
        }
        if (scopes.has('jerarquiaRutas'))
            bundles.add('jerarquiaRutas');
        if (scopes.has('jerarquiaUsuarios'))
            bundles.add('jerarquiaUsuarios');
        if (!bundles.size)
            return;
        setRealtimeSyncing(true);
        try {
            await hydrateData({ force: true, bundles });
            if (scopes.has('reglas')) {
                const endpointId = resolveActiveReglasEndpointId();
                if (endpointId === 'tenant-actualizar-global-reglas') {
                    const saSeleccionado = String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
                    if (saSeleccionado) {
                        const { rulesMap } = await refreshReglasCatalogoPorSaActualizar(endpointId, saSeleccionado);
                        seleccionarReglaJerarquiaPorSaActualizar(endpointId, saSeleccionado, rulesMap);
                    }
                }
            }
        }
        finally {
            setRealtimeSyncing(false);
        }
    });
    useGobernanzaCargaSelectsInlineEffect(crearContextoDiferido({ inlineModuloMenu: () => inlineModuloMenu, hydrateBundlesLoadedRef: () => hydrateBundlesLoadedRef, hydrateData: () => hydrateData }), [inlineModuloMenu.activeEndpoint?.id]);
    useGobernanzaJerarquiaRecursosEffect(crearContextoDiferido({ mode: () => mode, diosJerarquiaLoadRef: () => diosJerarquiaLoadRef, setDiosRecursosJerarquiaLoading: () => setDiosRecursosJerarquiaLoading, setDiosRecursosJerarquiaTree: () => setDiosRecursosJerarquiaTree, setDiosRecursosJerarquiaFlat: () => setDiosRecursosJerarquiaFlat, setDiosRecursosByFormId: () => setDiosRecursosByFormId }), [mode]);
    useGobernanzaSeccionReglasEffect(crearContextoDiferido({ isRulesMode: () => isRulesMode, activeSection: () => activeSection, setActiveSection: () => setActiveSection }), [isRulesMode, activeSection]);
    useGobernanzaSeccionBloqueadaEffect(crearContextoDiferido({ isRulesMode: () => isRulesMode, lockedSection: () => lockedSection, setActiveSection: () => setActiveSection, initialSection: () => initialSection }), [initialSection, isRulesMode, lockedSection]);
    useGobernanzaCatalogoCorporativoEffect(crearContextoDiferido({ endpointModal: () => endpointModal, setCatalogItemsLoaded: () => setCatalogItemsLoaded, loadCatalogItems: () => loadCatalogItems }), [endpointModal?.id]);
    const setFieldValue = (endpointId: string, key: string, value: string) => {
        const texto: unknown = value !== null && typeof value === 'object' ? gobernanzaEntityId(value) : value;
        setFormData((prev) => ({ ...prev, [endpointId]: { ...(prev[endpointId] || {}), [key]: texto as string } }));
    };
    useGobernanzaCorporativoAutomaticoEffect(crearContextoDiferido({ tenantGlobalActor: () => tenantGlobalActor, saJerarquiaConCorporativo: () => saJerarquiaConCorporativo, tenantGlobalSelects: () => tenantGlobalSelects, setFormData: () => setFormData }), [
        tenantGlobalActor,
        tenantGlobalSelects.coporativo,
        tenantGlobalSelects.nvlGeneracionTenant,
        saJerarquiaConCorporativo,
    ]);
    useGobernanzaNivelAutomaticoEffect(crearContextoDiferido({ getFieldValue: () => getFieldValue, tenantGlobalActor: () => tenantGlobalActor, tenantGlobalSelects: () => tenantGlobalSelects, setFieldValue: () => setFieldValue }), [tenantGlobalSelects.nvlGeneracionTenant, tenantGlobalActor?.rol]);
    useGobernanzaTargetActualizarEffect(crearContextoDiferido({ formData: () => formData, tenantUpdateTargets: () => tenantUpdateTargets, setFieldValue: () => setFieldValue }), [formData, tenantUpdateTargets]);
    useGobernanzaPrefillActualizarTenantEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, tenantActualizarLoadedIdRef: () => tenantActualizarLoadedIdRef, formData: () => formData, setTenantActualizarPrefillLoading: () => setTenantActualizarPrefillLoading, tenantActualizarLabelsRef: () => tenantActualizarLabelsRef, setFormData: () => setFormData }), [endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id, singleFormInline, availableEndpoints[0]?.id, formData?.['tenant-actualizar-global']?.id]);
    useGobernanzaPrefillTenantPropioEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, tenantGlobalActor: () => tenantGlobalActor, formData: () => formData, tenantActualizarLoadedIdRef: () => tenantActualizarLoadedIdRef, setTenantActualizarPrefillLoading: () => setTenantActualizarPrefillLoading, tenantActualizarLabelsRef: () => tenantActualizarLabelsRef, setFormData: () => setFormData }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        singleFormInline,
        availableEndpoints,
        tenantGlobalActor?.tenantGlobalId,
        formData?.['tenant-global-actualizar-propio']?.id,
    ]);
    useGobernanzaContextoTenantEndpointEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, tenantActualizarLoadedIdRef: () => tenantActualizarLoadedIdRef, tenantActualizarLabelsRef: () => tenantActualizarLabelsRef, setTenantActualizarPrefillLoading: () => setTenantActualizarPrefillLoading }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        singleFormInline,
        availableEndpoints,
    ]);
    const setCatalogSelectionFor = (endpointId: string, next: CatalogSelection) => {
        setCatalogSelection((prev) => ({
            ...prev,
            [endpointId]: {
                vistas: next.vistas.map((id) => normalizePermisoRefId(id)).filter(Boolean),
                acciones: next.acciones.map((id) => normalizePermisoRefId(id)).filter(Boolean),
            },
        }));
    };
    const setBulkAllFor = (endpointId: string, enabled: boolean) => {
        setBulkAllMode((prev) => ({ ...prev, [endpointId]: enabled }));
    };
    const { validarAlcanceDiosRegla, actorEsTenantSuperAdmin, actorEsTenantGlobalScope, actorEsTenantCorporativoScope, getSelectedRuleCatalogKey, getExtraVistaIdsReglaPlantillaCrear, getCatalogoVistaIdsRelacionadas, getTenantGlobalOptionsForPermUsuario, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciasUsuariosSeleccionadosParaPermUsuario, getHerenciaGlobalOpcionesParaTG, getCorporativosDelTG, getCorporativoByHerencia, endpointExcluyeUsuariosSuperAdminEnTenantGlobal, collectUsuariosListaParaTenantGlobal, resolveReglaTechoPermUsuario, recortarSeleccionAlTechoRegla, resolverReglaParametrizadaParaTenantGlobal, getTenantCorporativoOptions, resolveActiveReglasEndpointId, resolveSaJerarquiaMetasVisibles, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar, getPermisosCatalog, resolverVistaDesdeRutasSeguridad, getPermisos, getAccionesPorVistaDesdeRegla } = crearSelectoresPermisosGobernanza(crearContextoDiferido({ buildDiosReglaSaMetasMap: () => buildDiosReglaSaMetasMap, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel: () => getDiosReglaUsuariosPorTenantSel, getFieldValue: () => getFieldValue, ruleCatalog: () => ruleCatalog, buildCatalogSelectionFromReglaGlobal: () => buildCatalogSelectionFromReglaGlobal, endpointEsReglasGlobalesTenant: () => endpointEsReglasGlobalesTenant, resolveTenantGlobalParaReglasEndpoint: () => resolveTenantGlobalParaReglasEndpoint, vistas: () => vistas, rutasJerarquia: () => rutasJerarquia, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getCatalogSelection: () => getCatalogSelection, tenantGlobales: () => tenantGlobales, herenciasUsuario: () => herenciasUsuario, herenciasExistentesPorTG: () => herenciasExistentesPorTG, heredaGlobalOptions: () => heredaGlobalOptions, heredaGlobalScopeById: () => heredaGlobalScopeById, usuariosDestinoSel: () => usuariosDestinoSel, tenantCorporativos: () => tenantCorporativos, resolveSaIdsEquivalentes: () => resolveSaIdsEquivalentes, endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, preferredActionId: () => preferredActionId, initialEndpointId: () => initialEndpointId, tenantSuperAdminsJerarquiaCounters: () => tenantSuperAdminsJerarquiaCounters, saFilterByEndpoint: () => saFilterByEndpoint, jerarquiaSaCounters: () => jerarquiaSaCounters, jerarquiaUsuariosRef: () => jerarquiaUsuariosRef, tenantGlobalSelects: () => tenantGlobalSelects, ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN: () => ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA: () => ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, tenantGlobalesOpcionesDesdeReglasPorSa: () => tenantGlobalesOpcionesDesdeReglasPorSa, saJerarquiaConCorporativo: () => saJerarquiaConCorporativo, getPermisosCatalogBase: () => getPermisosCatalogBase, saJerarquiaPosicion: () => saJerarquiaPosicion, permisoData: () => permisoData }));
    const applySuiteCatalogSelection = (endpointId: string, suiteId: string) => {
        setSuiteSelByEndpoint((prev) => ({ ...prev, [endpointId]: suiteId }));
        setExpandedModulos(new Set());
    };
    const aplicarUsuariosDesdeJerarquiaRef = (endpointId: string, tgId: string) => {
        const snap = jerarquiaUsuariosRef.current;
        const id = String(tgId || '').trim();
        if (!snap || !id)
            return;
        const lista = collectUsuariosListaParaTenantGlobal(snap, id, {
            globalesReglas: endpointExcluyeUsuariosSuperAdminEnTenantGlobal(endpointId),
        });
        setUsuariosDisponibles((prev) => ({ ...prev, [endpointId]: lista }));
        setUsuariosDestinoSel((prev) => ({
            ...prev,
            [endpointId]: (prev[endpointId] || []).filter((idSel) => lista.some((u) => u.id === idSel)),
        }));
    };
    const { cargarUsuariosParaEndpoint, aplicarHeredaYCatalogoPermUsuario, sincronizarContextoTenantGlobalPermUsuario, cargarHerenciasExistentesTG, cargarHerenciasPorUsuario, applyPermAdminTenantGlobalSelection, applyRuleToForm, clearEndpointModalForm } = crearFormulariosGobernanza(crearContextoDiferido({ endpointExcluyeUsuariosSuperAdminEnTenantGlobal: () => endpointExcluyeUsuariosSuperAdminEnTenantGlobal, jerarquiaUsuariosRef: () => jerarquiaUsuariosRef, collectUsuariosListaParaTenantGlobal: () => collectUsuariosListaParaTenantGlobal, setUsuariosDisponibles: () => setUsuariosDisponibles, setUsuariosDestinoSel: () => setUsuariosDestinoSel, setLoadingUsuarios: () => setLoadingUsuarios, setCatalogSelectionFor: () => setCatalogSelectionFor, recortarSeleccionAlTechoRegla: () => recortarSeleccionAlTechoRegla, setFieldValue: () => setFieldValue, pintarCatalogoDesdeHerenciaRow: () => pintarCatalogoDesdeHerenciaRow, resolverReglaParametrizadaParaTenantGlobal: () => resolverReglaParametrizadaParaTenantGlobal, pintarCatalogoDesdeReglaId: () => pintarCatalogoDesdeReglaId, setSuiteSelByEndpoint: () => setSuiteSelByEndpoint, setHerenciasExistentesPorTG: () => setHerenciasExistentesPorTG, herenciasPorUsuario: () => herenciasPorUsuario, setLoadingHerenciasPorUsuario: () => setLoadingHerenciasPorUsuario, setHerenciasPorUsuario: () => setHerenciasPorUsuario, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setPermisos: () => setPermisos, setBulkAllFor: () => setBulkAllFor, setSyncInfoByEndpoint: () => setSyncInfoByEndpoint, setHerenciaAsociadaOptionsByEndpoint: () => setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint: () => setHerenciaAsociadaDataByEndpoint, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, setTenantCorpErrorByEndpoint: () => setTenantCorpErrorByEndpoint, fetchTenantCorporativosByGlobal: () => fetchTenantCorporativosByGlobal, ruleCatalog: () => ruleCatalog, setRuleCatalog: () => setRuleCatalog, contextos: () => contextos, buildCatalogSelectionFromReglaGlobal: () => buildCatalogSelectionFromReglaGlobal, getPermisosCatalog: () => getPermisosCatalog, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule, cargarPoliticasRuntimeParaReglaActualizar: () => cargarPoliticasRuntimeParaReglaActualizar, setDeltaByEndpoint: () => setDeltaByEndpoint, loadDeltaForRule: () => loadDeltaForRule, setVistasDesactivarSeleccion: () => setVistasDesactivarSeleccion, setResult: () => setResult, setResultData: () => setResultData, setDiosReglaAccionesSeleccion: () => setDiosReglaAccionesSeleccion, setDiosReglaRecursosSeleccion: () => setDiosReglaRecursosSeleccion, setDiosReglaTenantsSel: () => setDiosReglaTenantsSel, setDiosReglaUsuariosPorTenantSel: () => setDiosReglaUsuariosPorTenantSel }));
    const {
        pintarCatalogoDesdeHerenciaRow, pintarCatalogoDesdeReglaId, loadRuleCatalogParaAlcance,
        cargarPoliticasRuntimeParaReglaActualizar,
    } = crearCatalogoReglaFormulario({
        setCatalogSelectionFor, recortarSeleccionAlTechoRegla, ruleCatalog, getFieldValue,
        parsePoliticasRuntimeIdsFromRule, setPoliticasRuntimeCatalog, setReglasPoliticasRuntimeSel,
    });
    const {
        resolverReglaDiosParaSa, aplicarReglaDiosParametrizadaAlFormulario,
        aplicarSecurityPlatformDesdeSaDiosRegla,
    } = useReglaDiosGobernanza({
        ruleCatalog, jerarquiaSaCounters, setDiosReglaRecursosSeleccion, setDiosReglaAccionesSeleccion,
        setFieldValue, dominioPorSaMap, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects,
        parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel, setPoliticasRuntimeCatalog,
    });
    const { runHerenciaSyncCheck, applyHerenciaAsociadaSelection, fetchHerenciasAsociadasByTenantGlobal, refreshReglasCatalogoPorSaActualizar, fetchHerenciasConReglasParaTenant, fetchTenantGlobalesFromHerenciasJwt, fetchTenantCorporativosByGlobal, loadDeltaForRule } = crearHerenciasGobernanza(crearContextoDiferido({ getFieldValue: () => getFieldValue, tenantGlobalActor: () => tenantGlobalActor, getTenantGlobalOptions: () => getTenantGlobalOptions, setFieldValue: () => setFieldValue, setSyncRunningByEndpoint: () => setSyncRunningByEndpoint, setSyncInfoByEndpoint: () => setSyncInfoByEndpoint, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getPermisosCatalog: () => getPermisosCatalog, setCatalogSelectionFor: () => setCatalogSelectionFor, herenciaAsociadaDataByEndpoint: () => herenciaAsociadaDataByEndpoint, setPermisos: () => setPermisos, ruleCatalog: () => ruleCatalog, setHerenciaAsociadaOptionsByEndpoint: () => setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint: () => setHerenciaAsociadaDataByEndpoint, rutasJerarquia: () => rutasJerarquia, tenantGlobales: () => tenantGlobales, resolveTenantGlobalIdFromRule: () => resolveTenantGlobalIdFromRule, snapshotHerenciaPermisos: () => snapshotHerenciaPermisos, resolveSaIdCanonicoParaReglas: () => resolveSaIdCanonicoParaReglas, resolveSaIdsEquivalentes: () => resolveSaIdsEquivalentes, resolveRolSaReglasGlobales: () => resolveRolSaReglasGlobales, setRuleCatalog: () => setRuleCatalog, setReglas: () => setReglas, loadRuleCatalogParaAlcance: () => loadRuleCatalogParaAlcance, setTenantCorpLoadingByEndpoint: () => setTenantCorpLoadingByEndpoint, setTenantCorpErrorByEndpoint: () => setTenantCorpErrorByEndpoint, setTenantCorporativos: () => setTenantCorporativos, consultaReglasGlobalesRamaCorporativo: () => consultaReglasGlobalesRamaCorporativo, setLoadingDeltaByEndpoint: () => setLoadingDeltaByEndpoint, setDeltaByEndpoint: () => setDeltaByEndpoint, contextos: () => contextos, buildCatalogSelectionFromReglaGlobal: () => buildCatalogSelectionFromReglaGlobal }));
    const { sincronizarCatalogoReglasYHerencia, sincronizarJerarquiaReglasGlobalesCrear, aplicarDiffPoliticasPadre } = crearSincronizacionGobernanza(crearContextoDiferido({ getFieldValue: () => getFieldValue, actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, getTenantGlobalOptions: () => getTenantGlobalOptions, tenantGlobalActor: () => tenantGlobalActor, setFieldValue: () => setFieldValue, herenciaAsociadaDataByEndpoint: () => herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint: () => herenciaAsociadaOptionsByEndpoint, ruleCatalog: () => ruleCatalog, ruleCatalogPermisosDigest: () => ruleCatalogPermisosDigest, setReglasHerenciaSyncBusy: () => setReglasHerenciaSyncBusy, loadRuleCatalogParaAlcance: () => loadRuleCatalogParaAlcance, tenantGlobales: () => tenantGlobales, resolveRolSaReglasGlobales: () => resolveRolSaReglasGlobales, setRuleCatalog: () => setRuleCatalog, fetchHerenciasAsociadasByTenantGlobal: () => fetchHerenciasAsociadasByTenantGlobal, setReglasHerenciaSyncReport: () => setReglasHerenciaSyncReport, saJerarquiaPosicion: () => saJerarquiaPosicion, setCrearReglasJerarquiaSyncing: () => setCrearReglasJerarquiaSyncing, setDiffPadreData: () => setDiffPadreData, setDiffPoliticasSel: () => setDiffPoliticasSel, setDiffVistasSel: () => setDiffVistasSel, setShowDiffPadreModal: () => setShowDiffPadreModal, hydrateData: () => hydrateData, resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, loadDeltaForRule: () => loadDeltaForRule, diffPadreData: () => diffPadreData, diffPoliticasSel: () => diffPoliticasSel, diffVistasSel: () => diffVistasSel, setAplicandoDiffPadre: () => setAplicandoDiffPadre }));
    useGobernanzaRefrescarHerenciasTrasCargaEffect(crearContextoDiferido({ hydrateLoadingPrevRef: () => hydrateLoadingPrevRef, loadingData: () => loadingData, resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getFieldValue: () => getFieldValue, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, fetchHerenciasAsociadasByTenantGlobal: () => fetchHerenciasAsociadasByTenantGlobal }), [loadingData, endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id]);
    const getPermisosCatalogBase = (endpointId: string, ruleIdOverride?: string, deltaOverride?: unknown) => computePermisosCatalog({
        vistas, rutasJerarquia, diosRecursosJerarquiaFlat, acciones, ruleCatalog,
        deltaByEndpoint, loadingDeltaByEndpoint, herenciaAsociadaDataByEndpoint, herenciasUsuario, tenantGlobales,
        tenantGlobalActor,
        getFieldValue, actorEsTenantGlobalScope, actorEsTenantSuperAdmin,
        permiteReglaDiosEnActualizarReglasGlobales,
        getHeredaOptionsPermitidasPorTenantGlobal, getHerenciaGlobalOpcionesParaTG,
        resolveReglaTechoPermUsuario,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        consultaReglasGlobalesRamaCorporativo,
        findReglaTechoJerarquiaSa,
        resolveSaParaReglasGlobalesEndpoint,
        resolveTenantGlobalIdFromRule,
        resolveTenantGlobalParaReglasEndpoint,
        saJerarquiaConCorporativo,
        scopeJwtSaAlcanceJerarquiaValidado,
    }, endpointId, ruleIdOverride, deltaOverride);
    const setPermisos = (endpointId: string, value: PermisoItem[]) => setPermisoData((prev) => ({ ...prev, [endpointId]: value }));
    const {
        seleccionarReglaJerarquiaPorSaActualizar, seleccionarReglaParametrizadaPorTenantActualizar,
        ensureReglaSeleccionadaParaVista, toggleCatalogItem, toggleReglaPoliticaRuntime,
        setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor, limpiarActualizarReglasAlCambiarSa,
        seleccionarTodasVistasDesactivar,
    } = crearSeleccionReglasGobernanza({
        actualizarReglasGlobalesSoloLectura, findReglaJerarquiaPorSa, setFieldValue, applyRuleToForm,
        saFilterByEndpoint, tenantGlobalActor, findReglaViewPorTenantGlobal,
        resolveTenantGlobalParaReglasEndpoint, getFieldValue, ruleCatalog, resolveTenantGlobalIdFromRule,
        normTenantIdReglas, getReglasFiltradasPorTenant, consultaReglasGlobalesRamaCorporativo,
        resolveReglaTechoPermUsuario, getCatalogSelection, setCatalogSelectionFor,
        setReglasPoliticasRuntimeSel, dominioPorSaMap, setDiosReglaTenantsSel,
        setDiosReglaUsuariosPorTenantSel, setTenantFilterByEndpoint, setDeltaByEndpoint, setPermisos,
        setVistasDesactivarSeleccion,
    });
    const {
        sincronizarReglasPermUsuarioTenantGlobal,
    } = crearSincronizacionPermUsuario({
        getFieldValue, setReglasHerenciaSyncBusy, hydrateData, cargarHerenciasExistentesTG,
        cargarUsuariosParaEndpoint, setFieldValue, setSuiteSelByEndpoint, usuariosDestinoSel,
        aplicarHeredaYCatalogoPermUsuario, setPermisos,
    });
    useEfectosReglasGobernanza({
        resolveActiveReglasEndpointId, getFieldValue, ruleCatalog, setPoliticasRuntimeCatalog,
        parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel, endpointModal, useModuloInlineFlow,
        inlineModuloMenu, preferredActionId, initialEndpointId, formData, setCrearReglasJerarquiaSyncing,
        tenantGlobales, tenantGlobalActor, permiteReglaDiosEnActualizarReglasGlobales, setRuleCatalog,
        jerarquiaSaCounters, tenantSuperAdminsJerarquiaCounters, resolveTenantGlobalIdFromRule,
        politicaRuntimeId, getDiosReglaTenantsSel, diosReglaTenantsSel, saFilterByEndpoint,
        resolveSaIdCanonicoParaReglas, setSaFilterByEndpoint, refreshReglasCatalogoPorSaActualizar,
        ruleCatalogRef, actualizarReglasGlobalesSoloLectura, seleccionarReglaJerarquiaPorSaActualizar,
        tenantFilterByEndpoint, ensureReglaSeleccionadaParaVista, getTenantGlobalesOpcionesPorSaActualizar,
        setTenantFilterByEndpoint, seleccionarReglaParametrizadaPorTenantActualizar,
        aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint, loadingData, reglas, contextos,
        resolveTenantGlobalParaReglasEndpoint, setDiosReglaTenantsSelFor, setFieldValue,
        aplicarSecurityPlatformDesdeSaDiosRegla, dominioPorSaMap, tenantGlobalSelects,
        resolverReglaDiosParaSa, getDiosReglaUsuariosPorTenantSel, reglaDiosAplicadaRef,
        aplicarReglaDiosParametrizadaAlFormulario, diosReglaUsuariosPorTenantSel,
        resolveSaParaReglasGlobalesEndpoint, reglaUsuarioAplicadaRef, setCatalogSelectionFor, acciones,
        setDiosReglaAccionesSeleccion, diosRecursosJerarquiaFlat, vistas, rutasJerarquia,
        setDiosReglaRecursosSeleccion,
    });
    useEfectosPrefillGobernanza({
        endpointModal, useModuloInlineFlow, inlineModuloMenu, singleFormInline, availableEndpoints,
        loadingData, tenantGlobalSelectsLoaded, tenantUpdateTargets, hydrateData,
        tenantSuperAdminsJerarquiaCounters, tenantGlobales, isHerenciaAdminPrecargaEndpoint,
        herenciasUsuario, resolveActiveHerenciaEndpointId, fetchTenantGlobalesFromHerenciasJwt,
        setTenantGlobales, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setFieldValue,
        fetchHerenciasConReglasParaTenant, getFieldValue, getTenantGlobalOptions,
        setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint, jerarquiaSaCounters,
        tenantGlobalActor, ruleCatalogPermisosDigest, formDataRef, fetchHerenciasAsociadasByTenantGlobal,
        actorEsTenantGlobalScope, getCorporativosDelTG, fetchTenantCorporativosByGlobal,
        getHerenciaGlobalOpcionesParaTG, tenantCorporativos, resolveTenantGlobalParaReglasEndpoint, formData,
        aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint, tenantFilterByEndpoint,
        getHeredaOptionsPermitidasPorTenantGlobal, actorEsTenantSuperAdmin,
        sincronizarContextoTenantGlobalPermUsuario, heredaGlobalOptions, ruleCatalog,
        herenciasExistentesPorTG, usuariosDestinoSel, setCatalogSelectionFor, getPermisosCatalog,
        getHerenciasUsuariosSeleccionadosParaPermUsuario,
    });
    const runEndpointSinGuardia = async (endpoint: EndpointSpec, opts?: RunEndpointOpts) => runEndpointLogic(endpoint, {
        diosReglaAccionesSeleccion, diosReglaRecursosSeleccion, dominioPorSaMap,
        reglas, ruleCatalog, running, suiteSelByEndpoint, tenantGlobalActor, tenantGlobalSelects,
        tenantSuperAdminsJerarquiaCounters, usuariosDestinoSel,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, herenciaAsociadaOptionsByEndpoint,
        rutasJerarquia, saJerarquiaConCorporativo, vistasDesactivarSeleccion,
        setResult, setResultData, setRunning, setFieldValue, setReglasPoliticasRuntimeSel,
        setVistasDesactivarSeleccion,
        actorEsTenantGlobalScope, actorEsTenantSuperAdmin, actualizarReglasGlobalesSoloLectura,
        appendPoliticasRuntimeIdsToBody, aplicarSecurityPlatformDesdeSaDiosRegla,
        buildDiosReglaSaMetasMap, findReglaTechoJerarquiaSa, getBulkAllMode,
        getCatalogSelection, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel,
        getFieldValue, getPermisos, getPermisosCatalog, hydrateData, recortarSeleccionAlTechoRegla,
        reglaSinTenantGlobalMaterializado, resolveReglaTechoPermUsuario,
        resolveSaParaReglasGlobalesEndpoint, resolveDominioTenatPorSa,
        resolveTenantGlobalIdFromRule, resolveTenantGlobalParaReglasEndpoint,
        validarAlcanceDiosRegla,
    }, opts);
    const runEndpoint = conGuardiaRedireccion(runEndpointSinGuardia);
    return {
        lockedSection,
        syncRouteWithEndpoint,
        onRouteEndpointClear,
        cardDesignQueryParam,
        enableCardDesignEditor,
        operacionesHub,
        singleFormInline,
        RULES_ENDPOINT_IDS,
        DIOS_REGLAS_ENDPOINT_IDS,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA,
        effectiveOperacionesHub,
        isRulesMode,
        compactShell,
        activeSection,
        setActiveSection,
        endpointModal,
        setEndpointModal,
        cardDesignById,
        updateCardDesignForEndpoint,
        endpointSearch,
        setEndpointSearch,
        reglasSearch,
        setReglasSearch,
        vistaSearchByEndpoint,
        setVistaSearchByEndpoint,
        reglasTenantFilter,
        setReglasTenantFilter,
        loadingData,
        realtimeSyncing,
        realtimeConnected,
        running,
        result,
        resultData,
        tenantGlobales,
        tenantSuperAdminsJerarquiaCounters,
        jerarquiaSaCounters,
        diffPadreData,
        showDiffPadreModal,
        setShowDiffPadreModal,
        diffPoliticasSel,
        setDiffPoliticasSel,
        diffVistasSel,
        setDiffVistasSel,
        aplicandoDiffPadre,
        vistas,
        acciones,
        reglas,
        contextos,
        ruleCatalog,
        dominioPorSaMap,
        diosReglaAccionesSeleccion,
        setDiosReglaAccionesSeleccion,
        diosReglaRecursosSeleccion,
        setDiosReglaRecursosSeleccion,
        politicasRuntimeCatalog,
        setReglasPoliticasRuntimeSel,
        bulkAllMode,
        tenantGlobalSelects,
        tenantActualizarPrefillLoading,
        tenantActualizarLoadedIdRef,
        tenantActualizarLabelsRef,
        tenantGlobalActor,
        tenantCorpLoadingByEndpoint,
        tenantCorpErrorByEndpoint,
        herenciasUsuario,
        herenciasExistentesPorTG,
        herenciasPorUsuario,
        loadingHerenciasPorUsuario,
        herenciaAsociadaOptionsByEndpoint,
        setHerenciaAsociadaOptionsByEndpoint,
        herenciaAsociadaDataByEndpoint,
        setHerenciaAsociadaDataByEndpoint,
        vistasDesactivarSeleccion,
        setVistasDesactivarSeleccion,
        syncInfoByEndpoint,
        setSyncInfoByEndpoint,
        syncRunningByEndpoint,
        herenciaDetalle,
        setHerenciaDetalle,
        reglasHerenciaSyncReport,
        setReglasHerenciaSyncReport,
        reglasHerenciaSyncBusy,
        crearReglasJerarquiaSyncing,
        setCrearReglasJerarquiaSyncing,
        rutasJerarquia,
        diosRecursosJerarquiaTree,
        diosRecursosJerarquiaFlat,
        diosRecursosJerarquiaLoading,
        diosRecursosByFormId,
        suiteSelByEndpoint,
        setSuiteSelByEndpoint,
        expandedModulos,
        setExpandedModulos,
        usuariosDestinoSel,
        setUsuariosDestinoSel,
        usuariosDisponibles,
        loadingUsuarios,
        catalogSeedRunning,
        catalogItems,
        catalogItemsLoaded,
        deltaByEndpoint,
        setDeltaByEndpoint,
        loadingDeltaByEndpoint,
        tenantFilterByEndpoint,
        setTenantFilterByEndpoint,
        saFilterByEndpoint,
        setSaFilterByEndpoint,
        handleCatalogSeedDefaults,
        tenantUpdateTargets,
        endpointDisponibleParaScope,
        diosReglasDisponibleModal,
        modoSoloLecturaReglasDios,
        diosReglaAlcanceFormularioEditable,
        puedeMostrarToolbarSincronizarDios,
        getFieldValue,
        permiteReglaDiosEnActualizarReglasGlobales,
        actualizarReglasGlobalesSoloLectura,
        consultaReglasGlobalesRamaCorporativo,
        getCatalogSelection,
        resolveTenantGlobalParaReglasEndpoint,
        endpointEsReglasGlobalesTenant,
        getReglasFiltradasPorTenant,
        resolveSaIdCanonicoParaReglas,
        reglaSinTenantGlobalMaterializado,
        findReglaJerarquiaPorSa,
        getBulkAllMode,
        politicaRuntimeId,
        politicaRuntimeLabel,
        getReglasPoliticasRuntimeSel,
        getDiosReglaTenantsSel,
        getDiosReglaUsuariosPorTenantSel,
        buildDiosReglaSaMetasMap,
        esJwtSoloTenantSuperAdmin,
        saJerarquiaTieneCorporativoEnCountersEfectivo,
        saJerarquiaConCorporativo,
        saJerarquiaPosicion,
        saJerarquiaPosicionDropdown,
        padreTotalVistas,
        saPuedeSincronizarJerarquia,
        scopeJwtSaAlcanceJerarquiaValidado,
        diosReglaDiosExecuteDisabledReason,
        diosReglaDiosExecuteButtonClassName,
        availableEndpoints,
        sectionCounts,
        endpointsBySection,
        endpointNavItems,
        designRouteEndpoint,
        gobernanzaCapabilityContext,
        inlineModuloResolved,
        useModuloInlineFlow,
        esModuloPoliticaBypass,
        esModuloPoliticasRuntime,
        esModuloPoliticaEspecial,
        inlineModuloMenu,
        resolveAccionMenuDesdeEndpointTab,
        resolveEndpointInlineDesdeMenu,
        esFormularioHojaPublicado,
        inlineModuloValidacion,
        inlineModuloEndpointIds,
        clearDesignRoute,
        lastOpenedRouteEndpointRef,
        sincronizarReglasPermUsuarioTenantGlobal,
        hydrateData,
        setFieldValue,
        setCatalogSelectionFor,
        seleccionarReglaJerarquiaPorSaActualizar,
        seleccionarReglaParametrizadaPorTenantActualizar,
        toggleCatalogItem,
        setBulkAllFor,
        toggleReglaPoliticaRuntime,
        setDiosReglaTenantsSelFor,
        setDiosReglaUsuariosPorTenantFor,
        actorEsTenantSuperAdmin,
        actorEsTenantGlobalScope,
        actorEsTenantCorporativoScope,
        getSelectedRuleCatalogKey,
        getExtraVistaIdsReglaPlantillaCrear,
        getCatalogoVistaIdsRelacionadas,
        getTenantGlobalOptionsForPermUsuario,
        getHeredaOptionsPermitidasPorTenantGlobal,
        getHerenciasUsuariosSeleccionadosParaPermUsuario,
        getHerenciaGlobalOpcionesParaTG,
        getCorporativosDelTG,
        getCorporativoByHerencia,
        getTenantCorporativoOptions,
        resolveActiveReglasEndpointId,
        resolveSaJerarquiaMetasVisibles,
        getTenantGlobalOptions,
        getTenantGlobalesOpcionesPorSaActualizar,
        getPermisosCatalog,
        resolverVistaDesdeRutasSeguridad,
        getPermisos,
        getAccionesPorVistaDesdeRegla,
        applySuiteCatalogSelection,
        aplicarUsuariosDesdeJerarquiaRef,
        cargarUsuariosParaEndpoint,
        sincronizarContextoTenantGlobalPermUsuario,
        cargarHerenciasPorUsuario,
        applyPermAdminTenantGlobalSelection,
        applyRuleToForm,
        clearEndpointModalForm,
        limpiarActualizarReglasAlCambiarSa,
        runHerenciaSyncCheck,
        applyHerenciaAsociadaSelection,
        fetchHerenciasAsociadasByTenantGlobal,
        refreshReglasCatalogoPorSaActualizar,
        fetchHerenciasConReglasParaTenant,
        fetchTenantCorporativosByGlobal,
        sincronizarCatalogoReglasYHerencia,
        setPermisos,
        runEndpoint,
        sincronizarJerarquiaReglasGlobalesCrear,
        aplicarDiffPoliticasPadre,
        seleccionarTodasVistasDesactivar,
    };
}
