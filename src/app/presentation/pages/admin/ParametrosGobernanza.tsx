import Precarga from '@/app/presentation/components/common/Precarga';
import { useMemo } from 'react';
import { renderGobernanzaEndpointForm } from './gobernanza/renderGobernanzaEndpointForm';
/** @module Vista de parametros de gobernanza: formularios, tarjetas y dialogos. */
import { GOBERNANZA_MODULO_POLITICA_BYPASS,GOBERNANZA_MODULO_POLITICAS_RUNTIME,GOBERNANZA_MODULO_TENANT } from "@/app/config/gobernanza/support/gobernanzaModuloConfig";
import { useParametrosGobernanza } from '@/app/hooks/useParametrosGobernanza';
import { governanceEndpointActionId,governanceEndpointConfigureActionId,GovernedButton } from "@/app/presentation/actions";
import { DiosReglaAccesoFullHelpSection } from "@/app/presentation/pages/admin/gobernanza/DiosReglaAccesoFullHelpSection";
import { getGobernanzaAuditoriaSpec } from "@/app/presentation/pages/admin/gobernanza/gobernanzaAuditoriaSpec";
import { GobernanzaCardDesignForm } from "@/app/presentation/pages/admin/gobernanza/GobernanzaCardDesignForm";
import { GobernanzaFlowHelpProvider } from "@/app/presentation/pages/admin/gobernanza/gobernanzaFlowHelpContext";
import { GobernanzaFormFieldsInner } from "@/app/presentation/pages/admin/gobernanza/GobernanzaFormFieldsInner";
import { GobernanzaFormResultSlot } from "@/app/presentation/pages/admin/gobernanza/GobernanzaFormResultSlot";
import { GobernanzaHerenciaAsociadaDetalle } from "@/app/presentation/pages/admin/gobernanza/GobernanzaHerenciaAsociadaDetalle";
import { GobernanzaHerenciaSelectionBuilder } from "@/app/presentation/pages/admin/gobernanza/GobernanzaHerenciaSelectionBuilder";
import { GobernanzaModuloDinamico } from "@/app/presentation/pages/admin/gobernanza/GobernanzaModuloDinamico";
import { GobernanzaModuloOperativoShell } from "@/app/presentation/pages/admin/gobernanza/GobernanzaModuloOperativoShell";
import { GobernanzaPermisosBuilder } from "@/app/presentation/pages/admin/gobernanza/GobernanzaPermisosBuilder";
import { ActualizarTenantGlobalActionCard,DesactivarTenantGlobalActionCard,EliminarTenantGlobalActionCard,ListarTenantGlobalActionCard } from "@/app/presentation/pages/admin/gobernanza/GobernanzaTenantActionCards";
import { ParametrosGobernanzaCtx } from "@/app/presentation/pages/admin/gobernanza/ParametrosGobernanzaCtx";
import { ParametrosGobernanzaEndpointDesignMenu } from "@/app/presentation/pages/admin/gobernanza/ParametrosGobernanzaEndpointDesignMenu";
import { METHOD_STYLE,SECTION_META } from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaSectionUi";
import { PoliticaBypassPanel } from "@/app/presentation/pages/admin/PoliticaBypassPanel";
import { PoliticasRuntimePanel } from "@/app/presentation/pages/admin/PoliticasRuntimePanel";
import { buildDiosReglaSaAccesoHelpRows } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { computeGobernanzaEndpointCapabilities } from "@/app/services/gobernanza/support/gobernanzaEndpointCapabilities";
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { resolveDominioTenatPorSa } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { reconectarSocket } from "@/app/socket/socketService";
import { cardPathClassForDesign,cardShellClassForDesign,DEFAULT_GOBERNANZA_CARD_DESIGN } from "@/app/types/gobernanza/support/gobernanzaCardDesignTypes";
import type { EndpointActor,EndpointSection,EndpointSpec,ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Loader2,Play,RefreshCw,Search,Settings2,Shield,ShieldCheck } from "lucide-react";
import React,{ useCallback } from "react";
import { toast } from "react-toastify";
export type { EndpointActor,EndpointSection,EndpointSpec,FieldSpec,FieldType,HttpMethod,ParametrosGobernanzaProps } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
export default function ParametrosGobernanza(props: ParametrosGobernanzaProps) {
    const { lockedSection, syncRouteWithEndpoint, onRouteEndpointClear, cardDesignQueryParam, enableCardDesignEditor, singleFormInline, RULES_ENDPOINT_IDS, DIOS_REGLAS_ENDPOINT_IDS, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, effectiveOperacionesHub, isRulesMode, compactShell, activeSection, setActiveSection, endpointModal, setEndpointModal, cardDesignById, updateCardDesignForEndpoint, endpointSearch, setEndpointSearch, reglasSearch, setReglasSearch, vistaSearchByEndpoint, setVistaSearchByEndpoint, reglasTenantFilter, setReglasTenantFilter, loadingData, realtimeSyncing, realtimeConnected, running, result, resultData, tenantGlobales, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters, diffPadreData, showDiffPadreModal, setShowDiffPadreModal, diffPoliticasSel, setDiffPoliticasSel, diffVistasSel, setDiffVistasSel, aplicandoDiffPadre, vistas, acciones, reglas, contextos, ruleCatalog, dominioPorSaMap, diosReglaAccionesSeleccion, setDiosReglaAccionesSeleccion, diosReglaRecursosSeleccion, setDiosReglaRecursosSeleccion, politicasRuntimeCatalog, setReglasPoliticasRuntimeSel, bulkAllMode, tenantGlobalSelects, tenantActualizarPrefillLoading, tenantActualizarLoadedIdRef, tenantActualizarLabelsRef, tenantGlobalActor, tenantCorpLoadingByEndpoint, tenantCorpErrorByEndpoint, herenciasUsuario, herenciasExistentesPorTG, herenciasPorUsuario, loadingHerenciasPorUsuario, herenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaOptionsByEndpoint, herenciaAsociadaDataByEndpoint, setHerenciaAsociadaDataByEndpoint, vistasDesactivarSeleccion, setVistasDesactivarSeleccion, syncInfoByEndpoint, setSyncInfoByEndpoint, syncRunningByEndpoint, herenciaDetalle, setHerenciaDetalle, reglasHerenciaSyncReport, setReglasHerenciaSyncReport, reglasHerenciaSyncBusy, crearReglasJerarquiaSyncing, setCrearReglasJerarquiaSyncing, rutasJerarquia, diosRecursosJerarquiaTree, diosRecursosJerarquiaFlat, diosRecursosJerarquiaLoading, diosRecursosByFormId, suiteSelByEndpoint, setSuiteSelByEndpoint, expandedModulos, setExpandedModulos, usuariosDestinoSel, setUsuariosDestinoSel, usuariosDisponibles, loadingUsuarios, catalogSeedRunning, catalogItems, catalogItemsLoaded, deltaByEndpoint, setDeltaByEndpoint, loadingDeltaByEndpoint, tenantFilterByEndpoint, setTenantFilterByEndpoint, saFilterByEndpoint, setSaFilterByEndpoint, handleCatalogSeedDefaults, tenantUpdateTargets, endpointDisponibleParaScope, diosReglasDisponibleModal, modoSoloLecturaReglasDios, diosReglaAlcanceFormularioEditable, puedeMostrarToolbarSincronizarDios, getFieldValue, permiteReglaDiosEnActualizarReglasGlobales, actualizarReglasGlobalesSoloLectura, consultaReglasGlobalesRamaCorporativo, getCatalogSelection, resolveTenantGlobalParaReglasEndpoint, endpointEsReglasGlobalesTenant, getReglasFiltradasPorTenant, resolveSaIdCanonicoParaReglas, reglaSinTenantGlobalMaterializado, findReglaJerarquiaPorSa, getBulkAllMode, politicaRuntimeId, politicaRuntimeLabel, getReglasPoliticasRuntimeSel, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, buildDiosReglaSaMetasMap, esJwtSoloTenantSuperAdmin, saJerarquiaTieneCorporativoEnCountersEfectivo, saJerarquiaConCorporativo, saJerarquiaPosicion, saJerarquiaPosicionDropdown, padreTotalVistas, saPuedeSincronizarJerarquia, scopeJwtSaAlcanceJerarquiaValidado, diosReglaDiosExecuteDisabledReason, diosReglaDiosExecuteButtonClassName, availableEndpoints, sectionCounts, endpointsBySection, endpointNavItems, designRouteEndpoint, gobernanzaCapabilityContext, inlineModuloResolved, useModuloInlineFlow, esModuloPoliticaBypass, esModuloPoliticasRuntime, esModuloPoliticaEspecial, inlineModuloMenu, resolveAccionMenuDesdeEndpointTab, resolveEndpointInlineDesdeMenu, esFormularioHojaPublicado, inlineModuloValidacion, inlineModuloEndpointIds, clearDesignRoute, lastOpenedRouteEndpointRef, sincronizarReglasPermUsuarioTenantGlobal, hydrateData, setFieldValue, setCatalogSelectionFor, seleccionarReglaJerarquiaPorSaActualizar, seleccionarReglaParametrizadaPorTenantActualizar, toggleCatalogItem, setBulkAllFor, toggleReglaPoliticaRuntime, setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor, actorEsTenantSuperAdmin, actorEsTenantGlobalScope, actorEsTenantCorporativoScope, getSelectedRuleCatalogKey, getExtraVistaIdsReglaPlantillaCrear, getCatalogoVistaIdsRelacionadas, getTenantGlobalOptionsForPermUsuario, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciasUsuariosSeleccionadosParaPermUsuario, getHerenciaGlobalOpcionesParaTG, getCorporativosDelTG, getCorporativoByHerencia, getTenantCorporativoOptions, resolveActiveReglasEndpointId, resolveSaJerarquiaMetasVisibles, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar, getPermisosCatalog, resolverVistaDesdeRutasSeguridad, getPermisos, getAccionesPorVistaDesdeRegla, applySuiteCatalogSelection, aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint, sincronizarContextoTenantGlobalPermUsuario, cargarHerenciasPorUsuario, applyPermAdminTenantGlobalSelection, applyRuleToForm, clearEndpointModalForm, limpiarActualizarReglasAlCambiarSa, runHerenciaSyncCheck, applyHerenciaAsociadaSelection, fetchHerenciasAsociadasByTenantGlobal, refreshReglasCatalogoPorSaActualizar, fetchHerenciasConReglasParaTenant, fetchTenantCorporativosByGlobal, sincronizarCatalogoReglasYHerencia, setPermisos, runEndpoint, sincronizarJerarquiaReglasGlobalesCrear, aplicarDiffPoliticasPadre, seleccionarTodasVistasDesactivar, } = useParametrosGobernanza(props);
    const renderGobernanzaFlowHelpExtra = useCallback((endpointId: string) => {
        if (endpointId !== 'tenant-crear-dios-reglas' && endpointId !== 'tenant-actualizar-dios-reglas') {
            return null;
        }
        const metas = Array.from(buildDiosReglaSaMetasMap().values());
        const rows = buildDiosReglaSaAccesoHelpRows(metas, jerarquiaSaCounters, String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        return (<DiosReglaAccesoFullHelpSection rows={rows} jwtScopeFullValidado={scopeJwtSaAlcanceJerarquiaValidado} jwtSaTieneCorporativo={saJerarquiaTieneCorporativoEnCountersEfectivo}/>);
    }, [
        tenantSuperAdminsJerarquiaCounters,
        jerarquiaSaCounters,
        tenantGlobalActor?.tenantSuperAdminId,
        saJerarquiaTieneCorporativoEnCountersEfectivo,
        scopeJwtSaAlcanceJerarquiaValidado,
    ]);
    const gobernanzaFlowHelpContextValue = useMemo(() => ({ renderHelpExtra: renderGobernanzaFlowHelpExtra }), [renderGobernanzaFlowHelpExtra]);
    const renderHerenciaAsociadaDetalle = (endpointId: string): React.ReactElement | null => <GobernanzaHerenciaAsociadaDetalle endpointId={endpointId}/>;
    const actorBadge = (actor: EndpointActor): string => actor === 'tenantSuperAdmin' ? 'tenantSuperAdmin (DIOS)' : actor === 'tenantGlobal' ? 'tenantGlobal (ADMIN)' : 'Ambos';
    const renderPermisosBuilder = (endpoint: EndpointSpec) => <GobernanzaPermisosBuilder endpoint={endpoint}/>;
    const renderHerenciaSelectionBuilder = (endpoint: EndpointSpec) => <GobernanzaHerenciaSelectionBuilder endpoint={endpoint}/>;
    const inlineExecuteLabel = (endpoint: EndpointSpec): string => {
        if (endpoint.method === 'GET')
            return 'Consultar';
        if (endpoint.method === 'POST')
            return 'Guardar';
        if (endpoint.method === 'PUT')
            return 'Actualizar';
        if (endpoint.method === 'DELETE')
            return 'Confirmar';
        return 'Ejecutar';
    };
    const renderFormResultSlot = (endpoint: EndpointSpec) => <GobernanzaFormResultSlot endpoint={endpoint}/>;
    const renderFormFieldsInner = (endpoint: EndpointSpec, opts?: {
        omitGenericFields?: boolean;
    }) => (<GobernanzaFormFieldsInner endpoint={endpoint} opts={opts}/>);
    const renderForm = (endpoint: EndpointSpec) => renderGobernanzaEndpointForm({ resolveAccionMenuDesdeEndpointTab, resolveEndpointInlineDesdeMenu, useModuloInlineFlow, inlineModuloResolved, inlineModuloMenu, effectiveOperacionesHub, diosReglasDisponibleModal, modoSoloLecturaReglasDios, actualizarReglasGlobalesSoloLectura, diosReglaDiosExecuteDisabledReason, running, actorEsTenantSuperAdmin, inlineModuloValidacion, inlineExecuteLabel, crearReglasJerarquiaSyncing, DIOS_REGLAS_ENDPOINT_IDS, diosReglaDiosExecuteButtonClassName, puedeMostrarToolbarSincronizarDios, runEndpoint, clearEndpointModalForm, reglasHerenciaSyncBusy, loadingData, sincronizarReglasPermUsuarioTenantGlobal, saPuedeSincronizarJerarquia, saJerarquiaPosicion, sincronizarJerarquiaReglasGlobalesCrear, showDiffPadreModal, diffPadreData, setShowDiffPadreModal, setDiffPoliticasSel, diffPoliticasSel, setDiffVistasSel, diffVistasSel, aplicandoDiffPadre, aplicarDiffPoliticasPadre, renderFormResultSlot, renderFormFieldsInner, gobernanzaCapabilityContext, RULES_ENDPOINT_IDS }, endpoint);
    const renderDesignPanel = (endpoint: EndpointSpec) => {
        const capabilities = computeGobernanzaEndpointCapabilities(endpoint, gobernanzaCapabilityContext);
        const readOnly = !capabilities.canEditCardDesign;
        const design = { ...DEFAULT_GOBERNANZA_CARD_DESIGN, ...cardDesignById[endpoint.id] };
        return (<GobernanzaCardDesignForm endpoint={endpoint} value={design} onChange={(next) => updateCardDesignForEndpoint(endpoint.id, next)} readOnly={readOnly} capabilities={capabilities} embeddedApiForm={renderForm(endpoint)}/>);
    };
    const pageTitle = isRulesMode ? 'Reglas Tenant' : 'Parametros Gobernanza';
    const pageDescription = isRulesMode
        ? 'Gestiona reglas globales y sincronizacion de permisos desde un flujo enfocado.'
        : 'Administra tenants, permisos y parametros corporativos desde un panel guiado.';
    const activeSectionMeta = SECTION_META[activeSection];
    const ActiveSectionIcon = activeSectionMeta.icon;
    const stats = [
        { label: 'Vistas', value: vistas.length },
        { label: 'Acciones', value: acciones.length },
        { label: 'Tenants', value: tenantGlobales.length },
        { label: 'Contextos', value: contextos.length },
        ...(isRulesMode ? [{ label: 'Reglas', value: availableEndpoints.length }] : []),
    ];
    const moduloDinamicoInline = useModuloInlineFlow && inlineModuloResolved ? (<GobernanzaModuloDinamico variant="operational" menuLayout={effectiveOperacionesHub || activeSection !== 'tenant' ? 'tabs' : 'grid'} menuState={inlineModuloMenu} paginaComponent="ParametrosGobernanza" renderForm={renderForm} getCapabilities={(ep) => computeGobernanzaEndpointCapabilities(ep, gobernanzaCapabilityContext)} getAuditoria={(ep) => getGobernanzaAuditoriaSpec(ep, getFieldValue)} hideTabsWhenSingleForm={!effectiveOperacionesHub && esFormularioHojaPublicado} menuOnly={false} hideSubmenuHeader={effectiveOperacionesHub} hideParametrizarMenu={effectiveOperacionesHub}/>) : null;
    const _ctxValue = {
        acciones,
        catalogItems,
        catalogItemsLoaded,
        catalogSeedRunning,
        contextos,
        deltaByEndpoint,
        diosRecursosByFormId,
        diosRecursosJerarquiaFlat,
        diosRecursosJerarquiaLoading,
        diosRecursosJerarquiaTree,
        diosReglaAccionesSeleccion,
        diosReglaRecursosSeleccion,
        herenciaAsociadaDataByEndpoint,
        herenciaAsociadaOptionsByEndpoint,
        herenciasExistentesPorTG,
        herenciasPorUsuario,
        herenciasUsuario,
        jerarquiaSaCounters,
        loadingData,
        loadingDeltaByEndpoint,
        loadingHerenciasPorUsuario,
        loadingUsuarios,
        politicasRuntimeCatalog,
        reglas,
        ruleCatalog,
        rutasJerarquia,
        saFilterByEndpoint,
        suiteSelByEndpoint,
        syncInfoByEndpoint,
        syncRunningByEndpoint,
        tenantActualizarPrefillLoading,
        tenantCorpErrorByEndpoint,
        tenantCorpLoadingByEndpoint,
        tenantFilterByEndpoint,
        tenantGlobalActor,
        tenantGlobalSelects,
        tenantGlobales,
        tenantSuperAdminsJerarquiaCounters,
        tenantUpdateTargets,
        usuariosDestinoSel,
        usuariosDisponibles,
        vistasDesactivarSeleccion,
        vistas,
        DIOS_REGLAS_ENDPOINT_IDS,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA,
        TENANT_SUPERADMIN_SCOPE_PREFIX,
        saJerarquiaConCorporativo,
        saJerarquiaPosicion,
        saJerarquiaPosicionDropdown,
        padreTotalVistas,
        esJwtSoloTenantSuperAdmin,
        scopeJwtSaAlcanceJerarquiaValidado,
        saJerarquiaTieneCorporativoEnCountersEfectivo,
        tenantActualizarLoadedIdRef,
        tenantActualizarLabelsRef,
        dominioPorSaMap,
        running,
        setDeltaByEndpoint,
        setDiosReglaAccionesSeleccion,
        setDiosReglaRecursosSeleccion,
        setHerenciaAsociadaDataByEndpoint,
        setHerenciaAsociadaOptionsByEndpoint,
        setReglasPoliticasRuntimeSel,
        setSaFilterByEndpoint,
        setSuiteSelByEndpoint,
        setSyncInfoByEndpoint,
        setTenantFilterByEndpoint,
        setUsuariosDestinoSel,
        setVistasDesactivarSeleccion,
        setCatalogSelectionFor,
        setDiosReglaTenantsSelFor,
        setDiosReglaUsuariosPorTenantFor,
        setFieldValue,
        setPermisos,
        getCatalogSelection,
        getCatalogoVistaIdsRelacionadas,
        getExtraVistaIdsReglaPlantillaCrear,
        getSelectedRuleCatalogKey,
        getBulkAllMode,
        getPermisos,
        getAccionesPorVistaDesdeRegla,
        resolveActiveReglasEndpointId,
        resolveTenantGlobalParaReglasEndpoint,
        resolverVistaDesdeRutasSeguridad,
        seleccionarTodasVistasDesactivar,
        crearReglasJerarquiaSyncing,
        expandedModulos,
        bulkAllMode,
        result,
        resultData,
        reglasSearch,
        reglasTenantFilter,
        reglasHerenciaSyncBusy,
        vistaSearchByEndpoint,
        setCrearReglasJerarquiaSyncing,
        setExpandedModulos,
        setReglasSearch,
        setReglasTenantFilter,
        setVistaSearchByEndpoint,
        setBulkAllFor,
        getDiosReglaTenantsSel,
        getDiosReglaUsuariosPorTenantSel,
        getFieldValue,
        getHeredaOptionsPermitidasPorTenantGlobal,
        getHerenciaGlobalOpcionesParaTG,
        getHerenciasUsuariosSeleccionadosParaPermUsuario,
        getPermisosCatalog,
        getReglasPoliticasRuntimeSel,
        getReglasFiltradasPorTenant,
        getTenantCorporativoOptions,
        getTenantGlobalOptions,
        getTenantGlobalOptionsForPermUsuario,
        getTenantGlobalesOpcionesPorSaActualizar,
        getCorporativoByHerencia,
        getCorporativosDelTG,
        actorEsTenantSuperAdmin,
        actorEsTenantGlobalScope,
        actorEsTenantCorporativoScope,
        actualizarReglasGlobalesSoloLectura,
        applyHerenciaAsociadaSelection,
        applyPermAdminTenantGlobalSelection,
        applyRuleToForm,
        applySuiteCatalogSelection,
        aplicarUsuariosDesdeJerarquiaRef,
        buildDiosReglaSaMetasMap,
        cargarHerenciasPorUsuario,
        cargarUsuariosParaEndpoint,
        consultaReglasGlobalesRamaCorporativo,
        diosReglaAlcanceFormularioEditable,
        endpointDisponibleParaScope,
        endpointEsReglasGlobalesTenant,
        fetchHerenciasAsociadasByTenantGlobal,
        fetchHerenciasConReglasParaTenant,
        fetchTenantCorporativosByGlobal,
        findReglaJerarquiaPorSa,
        handleCatalogSeedDefaults,
        hydrateData,
        limpiarActualizarReglasAlCambiarSa,
        modoSoloLecturaReglasDios,
        permiteReglaDiosEnActualizarReglasGlobales,
        politicaRuntimeId,
        politicaRuntimeLabel,
        refreshReglasCatalogoPorSaActualizar,
        reglaSinTenantGlobalMaterializado,
        resolveDominioTenatPorSa,
        resolveSaIdCanonicoParaReglas,
        resolveSaJerarquiaMetasVisibles,
        runHerenciaSyncCheck,
        seleccionarReglaJerarquiaPorSaActualizar,
        seleccionarReglaParametrizadaPorTenantActualizar,
        sincronizarCatalogoReglasYHerencia,
        sincronizarContextoTenantGlobalPermUsuario,
        toggleCatalogItem,
        toggleReglaPoliticaRuntime,
        renderHerenciaAsociadaDetalle,
        renderHerenciaSelectionBuilder,
        renderPermisosBuilder,
    };
    if (singleFormInline) {
        const soloEndpoint = availableEndpoints[0] ?? null;
        return (<ParametrosGobernanzaCtx.Provider value={_ctxValue}>
      <GobernanzaFlowHelpProvider value={gobernanzaFlowHelpContextValue}>
        <div className="p-4 md:p-6">
          {soloEndpoint
                ? renderForm(soloEndpoint)
                : (<Precarga variante="seccion" mensaje="Cargando formulario" />)}
        </div>
      </GobernanzaFlowHelpProvider>
      </ParametrosGobernanzaCtx.Provider>);
    }
    return (<ParametrosGobernanzaCtx.Provider value={_ctxValue}>
    <GobernanzaFlowHelpProvider value={gobernanzaFlowHelpContextValue}>
    <div className={compactShell ? 'min-h-0' : 'min-h-screen bg-muted/50 p-4 md:p-6'}>
      {compactShell && (useModuloInlineFlow || esModuloPoliticaEspecial) ? (<GobernanzaModuloOperativoShell title={esModuloPoliticasRuntime
                ? GOBERNANZA_MODULO_POLITICAS_RUNTIME.label
                : esModuloPoliticaBypass
                    ? GOBERNANZA_MODULO_POLITICA_BYPASS.label
                    : inlineModuloMenu.panelTitle} description={esModuloPoliticasRuntime
                ? GOBERNANZA_MODULO_POLITICAS_RUNTIME.description
                : esModuloPoliticaBypass
                    ? GOBERNANZA_MODULO_POLITICA_BYPASS.description
                    : inlineModuloMenu.panelHint} submenuTitle={effectiveOperacionesHub || esModuloPoliticaEspecial ? undefined : inlineModuloMenu.submenuTitle} hideInfoBanner={effectiveOperacionesHub || esModuloPoliticaEspecial} menuLoading={esModuloPoliticaEspecial ? false : inlineModuloMenu.menuLoading} onRefreshMenu={() => inlineModuloMenu.refreshMenu()} onReloadData={() => void hydrateData({ force: true })} reloadingData={loadingData || realtimeSyncing} realtimeConnected={realtimeConnected} onRealtimeClick={() => {
                if (!realtimeConnected)
                    reconectarSocket();
                toast.info(realtimeConnected
                    ? 'Visualización de reglas y herencias en tiempo real activa.'
                    : 'Conexión en tiempo real inactiva. Intentando reconectar...');
            }} showNvlRestrictionsHelp={inlineModuloResolved?.slug === GOBERNANZA_MODULO_TENANT.slug}>
          {esModuloPoliticasRuntime ? (<PoliticasRuntimePanel />) : esModuloPoliticaBypass ? (<PoliticaBypassPanel />) : moduloDinamicoInline}
        </GobernanzaModuloOperativoShell>) : (<div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-muted/50 text-foreground">
                  <ShieldCheck className="h-5 w-5"/>
                </span>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Panel administrativo
                  </p>
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                    {pageTitle}
                  </h1>
                </div>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">{pageDescription}</p>
            </div>

            <div className="flex w-full flex-col gap-3 lg:max-w-xl">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {stats.map((item) => (<div key={item.label} className="rounded-md border border-border bg-muted/50 px-3 py-2">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-lg font-semibold text-foreground">{item.value}</p>
                  </div>))}
              </div>
              <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                <Button variant="outline" onClick={() => void hydrateData({ force: true })} disabled={loadingData} className="w-full justify-center sm:w-auto">
                  {loadingData ? (<Loader2 className="mr-2 h-4 w-4 animate-spin"/>) : (<RefreshCw className="mr-2 h-4 w-4"/>)}
                  Recargar datos API
                </Button>
              </div>
            </div>
          </div>
        </section>

        {!isRulesMode && !lockedSection && (<div className="grid gap-3 md:grid-cols-3">
            {(['tenant', 'permisos', 'corporativo'] as EndpointSection[]).map((section) => {
                    const meta = SECTION_META[section];
                    const Icon = meta.icon;
                    const selected = activeSection === section;
                    return (<button key={section} type="button" onClick={() => setActiveSection(section)} className={`rounded-lg border p-4 text-left transition-colors ${selected
                            ? 'border-primary/35 bg-primary/5 text-foreground shadow-sm'
                            : 'border-border bg-card text-foreground hover:border-input hover:bg-muted/50'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 rounded-md border p-2 ${selected ? 'border-primary/20 bg-card text-primary' : 'border-border bg-muted/50 text-muted-foreground'}`}>
                        <Icon className="h-4 w-4"/>
                      </span>
                      <div>
                        <h2 className="text-sm font-semibold">{meta.label}</h2>
                        <p className="mt-1 text-xs text-muted-foreground">{meta.description}</p>
                      </div>
                    </div>
                    <Badge variant={selected ? 'default' : 'outline'} className="shrink-0 rounded-md">
                      {sectionCounts[section]}
                    </Badge>
                  </div>
                </button>);
                })}
          </div>)}

        {useModuloInlineFlow && activeSection === 'tenant' ? (moduloDinamicoInline) : (<Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
                  <ActiveSectionIcon className="h-4 w-4"/>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {isRulesMode
                    ? 'Flujo de reglas'
                    : useModuloInlineFlow
                        ? inlineModuloMenu.panelTitle
                        : activeSectionMeta.label}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {isRulesMode
                    ? 'Flujo guiado solo para reglas de tenant'
                    : useModuloInlineFlow
                        ? inlineModuloMenu.panelHint
                        : `${activeSectionMeta.description} ${endpointsBySection.length} endpoints visibles.`}
                  </p>
                </div>
              </div>
              {!useModuloInlineFlow ? (<div className="relative w-full lg:max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/90"/>
                  <Input value={endpointSearch} onChange={(e) => setEndpointSearch(e.target.value)} placeholder="Buscar endpoint por nombre, ruta o metodo" className="pl-9"/>
                </div>) : null}
            </div>
            {enableCardDesignEditor && !useModuloInlineFlow ? (<ParametrosGobernanzaEndpointDesignMenu endpoints={endpointNavItems} designQueryParam={cardDesignQueryParam} canEditDesign={(ep) => computeGobernanzaEndpointCapabilities(ep, gobernanzaCapabilityContext).canEditCardDesign}/>) : null}
            {moduloDinamicoInline}
          </CardContent>
        </Card>)}

        {useModuloInlineFlow || activeSection === 'tenant' ? null : endpointsBySection.length === 0 ? (<Card className="border-dashed border-input bg-card shadow-sm">
            <CardContent className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
              <Search className="h-5 w-5 text-muted-foreground/90"/>
              <p className="text-sm font-medium text-foreground">Sin endpoints para mostrar</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Ajusta la busqueda o cambia de seccion para ver mas opciones.
              </p>
            </CardContent>
          </Card>) : (<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {endpointsBySection.map((endpoint) => {
                    const disponible = endpointDisponibleParaScope(endpoint);
                    const actionProps = {
                        endpoint,
                        disponible,
                        running: !!running[endpoint.id],
                        actorLabel: actorBadge(endpoint.actor),
                        shellClassName: enableCardDesignEditor ? cardShellClassForDesign(endpoint.id, cardDesignById) : undefined,
                        pathClassName: enableCardDesignEditor ? cardPathClassForDesign(endpoint.id, cardDesignById) : undefined,
                        spanClassName: endpoint.method === 'GET' ? 'md:col-span-2 xl:col-span-3' : undefined,
                        onConfigure: setEndpointModal,
                        onExecute: (ep: EndpointSpec) => ep.fields.length === 0 ? runEndpoint(ep) : setEndpointModal(ep),
                    };
                    if (endpoint.id === 'tenant-listar-libres-tenantglobal' || endpoint.id === 'tenant-listar-libres-superadmin') {
                        return <ListarTenantGlobalActionCard key={endpoint.id} {...actionProps}/>;
                    }
                    if (endpoint.id === 'tenant-actualizar-global' || endpoint.id === 'tenant-global-actualizar-propio') {
                        return <ActualizarTenantGlobalActionCard key={endpoint.id} {...actionProps}/>;
                    }
                    if (endpoint.id === 'tenant-desactivar-global') {
                        return <DesactivarTenantGlobalActionCard key={endpoint.id} {...actionProps}/>;
                    }
                    if (endpoint.id === 'tenant-eliminar-global') {
                        return <EliminarTenantGlobalActionCard key={endpoint.id} {...actionProps}/>;
                    }
                    return (<Card key={endpoint.id} className={cn('border-border bg-card shadow-sm transition-colors hover:border-primary/30', endpoint.method === 'GET' && 'md:col-span-2 xl:col-span-3', !disponible && 'opacity-75', enableCardDesignEditor && cardShellClassForDesign(endpoint.id, cardDesignById))}>
                  <CardHeader className="space-y-3 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <Badge className={`border ${METHOD_STYLE[endpoint.method]}`}>{endpoint.method}</Badge>
                      <div className="flex flex-wrap justify-end gap-2">
                        <Badge variant="outline" className="rounded-md">{actorBadge(endpoint.actor)}</Badge>
                        {!disponible ? <Badge variant="outline" className="rounded-md">Solo visible</Badge> : null}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <CardTitle className="text-base leading-snug text-foreground">{endpoint.title}</CardTitle>
                      <CardDescription className="line-clamp-2">{endpoint.description}</CardDescription>
                    </div>
                    {!disponible ? (<p className="rounded-md border border-warning/20 bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
                        Este bloque pertenece a otro scope y queda disponible solo como referencia.
                      </p>) : null}
                  </CardHeader>
                  <CardContent className="space-y-4 p-5 pt-0">
                    <p className={cn('rounded-md border border-border bg-muted/50 p-2 font-mono text-xs text-muted-foreground', endpoint.method !== 'GET' && 'line-clamp-2', enableCardDesignEditor && cardPathClassForDesign(endpoint.id, cardDesignById))}>
                      {endpoint.path}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <GovernedButton actionId={governanceEndpointConfigureActionId(endpoint.id)} variant="outline" onClick={() => setEndpointModal(endpoint)}>
                        <Settings2 className="mr-2 h-4 w-4"/>
                        Configurar
                      </GovernedButton>
                      <GovernedButton actionId={governanceEndpointActionId(endpoint.id)} onClick={() => endpoint.fields.length === 0 ? runEndpoint(endpoint) : setEndpointModal(endpoint)} disabled={!!running[endpoint.id] || !disponible}>
                        {running[endpoint.id] ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Play className="mr-2 h-4 w-4"/>}
                        Ejecutar
                      </GovernedButton>
                    </div>
                  </CardContent>
                </Card>);
                })}
          </div>)}
      </div>)}

      <Dialog open={!!herenciaDetalle} onOpenChange={(open) => !open && setHerenciaDetalle(null)}>
        <DialogContent className="max-h-[92vh] overflow-hidden p-0 sm:max-w-5xl">
          <DialogHeader className="border-b border-border px-6 py-4 pr-12">
            <DialogTitle className="text-base text-foreground">Detalle de herencias por usuario/tenant</DialogTitle>
          </DialogHeader>
          {herenciaDetalle ? (<div className="max-h-[calc(92vh-72px)] space-y-3 overflow-auto px-6 py-5 text-xs">
              <div className="grid gap-2 md:grid-cols-3">
                <div className="rounded border border-border bg-muted/50 p-2">Usuario: <span className="font-semibold">{String(herenciaDetalle?.usuario || herenciaDetalle?.usuarioId || '-')}</span></div>
                <div className="rounded border border-border bg-muted/50 p-2">Total herencias: <span className="font-semibold">{Number(herenciaDetalle?.totalHerencias || herenciaDetalle?.total || 0)}</span></div>
                <div className="rounded border border-border bg-muted/50 p-2">Tenant globales: <span className="font-semibold">{Array.isArray(herenciaDetalle?.tenantGlobales) ? herenciaDetalle.tenantGlobales.length : 0}</span></div>
              </div>

              <div className="overflow-auto rounded-lg border border-border bg-card">
                <table className="w-full min-w-[980px] text-left text-xs">
                  <thead className="bg-muted text-foreground">
                    <tr>
                      <th className="px-3 py-2">ID</th>
                      <th className="px-3 py-2">TenantGlobal</th>
                      <th className="px-3 py-2">TenantCorporativo</th>
                      <th className="px-3 py-2">Rol</th>
                      <th className="px-3 py-2">Vista(s)</th>
                      <th className="px-3 py-2">Nodo/Formulario</th>
                      <th className="px-3 py-2">Acciones (populate)</th>
                      <th className="px-3 py-2">Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Array.isArray(herenciaDetalle?.items) ? herenciaDetalle.items : []).map((row: any, idx: number) => (<tr key={String(row?._id || row?.iud || idx)} className="border-t border-border/80">
                        <td className="px-3 py-2 font-mono">{String(row?._id || row?.iud || '-')}</td>
                        <td className="px-3 py-2">{String(row?.tenantGlobal?._id || row?.tenantGlobal || '-')}</td>
                        <td className="px-3 py-2">{String(row?.tenantCorporativo?._id || row?.tenantCorporativo || '-')}</td>
                        <td className="px-3 py-2">{String(row?.rolId?.rol || row?.rolId?._id || row?.rolId || '-')}</td>
                        <td className="px-3 py-2">
                          {Array.isArray(row?.vistas) && row.vistas.length
                    ? row.vistas.map((v: any) => String(v?.name || v?.path || v?._id || '-')).join(', ')
                    : '-'}
                        </td>
                        <td className="px-3 py-2">
                          {Array.isArray(row?.vistas) && row.vistas.length
                    ? row.vistas
                        .map((v: any) => {
                        const nodo = String(v?.tipoNodo || '').trim();
                        const form = String(v?.formulariosConfig || '').trim();
                        if (nodo && form)
                            return `${nodo}/${form}`;
                        return nodo || form || '-';
                    })
                        .join(', ')
                    : '-'}
                        </td>
                        <td className="px-3 py-2">
                          {Array.isArray(row?.acciones) && row.acciones.length
                    ? row.acciones.map((a: any) => String(a?.etiquetas || a?.method || a?._id || '-')).join(', ')
                    : '-'}
                        </td>
                        <td className="px-3 py-2">{String(row?.fechaAsignacion || row?.createdAt || '-')}</td>
                      </tr>))}
                  </tbody>
                </table>
              </div>
            </div>) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!reglasHerenciaSyncReport} onOpenChange={(open) => !open && setReglasHerenciaSyncReport(null)}>
        <DialogContent className="max-h-[92vh] overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-base">Sincronización reglas y herencia</DialogTitle>
          </DialogHeader>
          {reglasHerenciaSyncReport ? (<div className="max-h-[76vh] space-y-3 overflow-auto pr-1">
              {reglasHerenciaSyncReport.reglaSeleccionada ? (<div className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-foreground">Regla/herencia validada del tenant seleccionado</p>
                  <p className="break-words text-muted-foreground">{reglasHerenciaSyncReport.reglaSeleccionada.nombre}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div><span className="font-medium">Fuente:</span> {reglasHerenciaSyncReport.reglaSeleccionada.fuente}</div>
                    <div><span className="font-medium">Vistas:</span> {reglasHerenciaSyncReport.reglaSeleccionada.vistasAntes} → {reglasHerenciaSyncReport.reglaSeleccionada.vistasDespues}</div>
                    <div><span className="font-medium">Acciones:</span> {reglasHerenciaSyncReport.reglaSeleccionada.accionesAntes} → {reglasHerenciaSyncReport.reglaSeleccionada.accionesDespues}</div>
                  </div>
                </div>) : null}
              <ul className="list-inside list-disc space-y-2 text-xs text-muted-foreground">
                {reglasHerenciaSyncReport.lineas.map((line, i) => (<li key={i}>{line}</li>))}
              </ul>
              {reglasHerenciaSyncReport.cambios.length ? (<div className="max-h-[52vh] overflow-auto rounded-md border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-background">
                      <tr>
                        <th className="px-2 py-2">Nombre / ruta</th>
                        <th className="px-2 py-2">Tipo</th>
                        <th className="px-2 py-2">Antes</th>
                        <th className="px-2 py-2">Después</th>
                        <th className="px-2 py-2">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reglasHerenciaSyncReport.cambios.map((cambio: any, index: number) => (<tr key={`${cambio?.rutaId || index}`} className="border-t border-border align-top">
                          <td className="px-2 py-2">
                            <div className="font-medium text-foreground">{String(cambio?.nombre || '-')}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">{String(cambio?.path || '-')}</div>
                          </td>
                          <td className="px-2 py-2">{String(cambio?.tipo || 'RUTA')}</td>
                          <td className="px-2 py-2">{cambio?.antes?.asociada ? 'Asociada' : 'No asociada'}</td>
                          <td className="px-2 py-2">{cambio?.despues?.asociada ? 'Asociada' : 'Sin cambio'}</td>
                          <td className="px-2 py-2">{String(cambio?.resultado || '-')}</td>
                        </tr>))}
                    </tbody>
                  </table>
                </div>) : (<p className="rounded-md border border-border p-3 text-xs text-muted-foreground">
                  No se detectaron rutas nuevas para asociar.
                </p>)}
              <div className="rounded-md border border-border p-3 text-xs">
                <p className="mb-2 font-semibold text-foreground">
                  Nuevas rutas/herencias disponibles para parametrizar ({reglasHerenciaSyncReport.nuevasParametrizables?.length || 0})
                </p>
                {reglasHerenciaSyncReport.nuevasParametrizables?.length ? (<ul className="max-h-44 space-y-2 overflow-auto">
                    {reglasHerenciaSyncReport.nuevasParametrizables.map((item: any, index: number) => (<li key={`${item?.rutaId || item?.path || index}`} className="rounded border border-border bg-muted/30 p-2">
                        <div className="font-medium text-foreground">{String(item?.nombre || item?.path || 'Ruta sin nombre')}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">{String(item?.path || '-')}</div>
                        <div className="mt-1 text-muted-foreground">Tipo: {String(item?.tipo || 'RUTA')} · Resultado: {String(item?.resultado || 'Pendiente de parametrizar')}</div>
                      </li>))}
                  </ul>) : (<p className="text-muted-foreground">La regla seleccionada ya está alineada; no hay nuevas rutas para parametrizar.</p>)}
              </div>
            </div>) : null}
          <div className="flex justify-end pt-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setReglasHerenciaSyncReport(null)}>
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {!useModuloInlineFlow ? (<Dialog open={Boolean(enableCardDesignEditor && designRouteEndpoint)} onOpenChange={(open) => {
                if (!open)
                    clearDesignRoute();
            }}>
        <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden sm:max-w-5xl">
          {designRouteEndpoint ? (<>
              <DialogHeader className="border-b border-border px-6 py-4 pr-12">
                <DialogTitle className="text-base text-foreground">{designRouteEndpoint.title}</DialogTitle>
                <p className="font-mono text-xs text-muted-foreground">{designRouteEndpoint.path}</p>
              </DialogHeader>
                <div className="min-h-0 flex-1 overflow-auto px-6 py-5">{renderDesignPanel(designRouteEndpoint)}</div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">
                <Button type="button" size="sm" onClick={clearDesignRoute}>
                  Cerrar
                </Button>
              </div>
            </>) : null}
        </DialogContent>
      </Dialog>) : null}

      <Dialog open={!!endpointModal &&
            !(useModuloInlineFlow && endpointModal && inlineModuloEndpointIds.has(endpointModal.id))} onOpenChange={(open) => {
            if (!open) {
                if (endpointModal?.id === 'tenant-actualizar-global-reglas') {
                    setSaFilterByEndpoint((prev) => {
                        const next = { ...prev };
                        delete next['tenant-actualizar-global-reglas'];
                        return next;
                    });
                    setTenantFilterByEndpoint((prev) => {
                        const next = { ...prev };
                        delete next['tenant-actualizar-global-reglas'];
                        return next;
                    });
                    setDeltaByEndpoint((prev) => { const next = { ...prev }; delete next['tenant-actualizar-global-reglas']; return next; });
                }
                setEndpointModal(null);
                if (syncRouteWithEndpoint) {
                    lastOpenedRouteEndpointRef.current = undefined;
                    onRouteEndpointClear?.();
                }
            }
        }}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-4xl">
          {endpointModal && (<>
              <DialogHeader className="border-b border-border px-6 py-4 pr-12">
                <DialogTitle className="flex items-center gap-2 text-base text-foreground">
                  <Shield className="h-5 w-5 text-muted-foreground"/> {endpointModal.title}
                </DialogTitle>
                <p className="font-mono text-xs text-muted-foreground">{endpointModal.path}</p>
              </DialogHeader>
              <div className="max-h-[calc(92vh-92px)] overflow-auto px-6 py-5">
                {renderForm(endpointModal)}
              </div>
            </>)}
        </DialogContent>
      </Dialog>
    </div>
    </GobernanzaFlowHelpProvider>
    </ParametrosGobernanzaCtx.Provider>);
}
