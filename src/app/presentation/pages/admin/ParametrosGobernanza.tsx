import { GobernanzaHerenciaDialogos } from './gobernanza/GobernanzaHerenciaDialogos';
import Precarga from '@/app/presentation/components/common/Precarga';
/** @module Vista de parametros de gobernanza: formularios, tarjetas y dialogos. */
import { GOBERNANZA_MODULO_TENANT } from "@/app/config/gobernanza/support/gobernanzaModuloConfig";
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
import { ConsultaTenantAcciones } from "@/app/presentation/pages/admin/gobernanza/ConsultaTenantAcciones";
import { GobernanzaModuloOperativoShell } from "@/app/presentation/pages/admin/gobernanza/GobernanzaModuloOperativoShell";
import { GobernanzaPermisosBuilder } from "@/app/presentation/pages/admin/gobernanza/GobernanzaPermisosBuilder";
import { ActualizarTenantGlobalActionCard,DesactivarTenantGlobalActionCard,EliminarTenantGlobalActionCard,ListarTenantGlobalActionCard } from "@/app/presentation/pages/admin/gobernanza/GobernanzaTenantActionCards";
import { construirContextoGobernanza } from "@/app/presentation/pages/admin/gobernanza/hooks/construirContextoGobernanza";
import { useParametrosGobernanzaVista } from "@/app/presentation/pages/admin/gobernanza/hooks/useParametrosGobernanzaVista";
import { GobernanzaDiffPadreDialog } from "@/app/presentation/pages/admin/gobernanza/GobernanzaDiffPadreDialog";
import { saDeAlcanceElegido, tipoConsultaTenant } from "@/app/services/gobernanza/consultaTenantPagina";
import { etiquetaActorGobernanza } from "@/app/services/gobernanza/parametrosGobernanzaVistaUtil";
import { ParametrosGobernanzaCtx } from "@/app/presentation/pages/admin/gobernanza/ParametrosGobernanzaCtx";
import { ParametrosGobernanzaEndpointDesignMenu } from "@/app/presentation/pages/admin/gobernanza/ParametrosGobernanzaEndpointDesignMenu";
import { ParametrosGobernanzaModalFormLayout } from "@/app/presentation/pages/admin/gobernanza/ParametrosGobernanzaModalFormLayout";
import { METHOD_STYLE,SECTION_META } from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaSectionUi";
import { GobernanzaPermisosFormByEndpoint } from "@/app/presentation/pages/admin/gobernanza/permisos-forms";
import { GobernanzaReglasFormByEndpoint } from "@/app/presentation/pages/admin/gobernanza/reglas-forms";
import { GobernanzaTenantFormByEndpoint } from "@/app/presentation/pages/admin/gobernanza/tenant-forms";
import { PoliticaBypassPanel } from "@/app/presentation/pages/admin/PoliticaBypassPanel";
import { PoliticasRuntimePanel } from "@/app/presentation/pages/admin/PoliticasRuntimePanel";
import { DIOS_REGLA_BTN_ACTIVO } from "@/app/services/gobernanza/support/diosReglaButtonStyles";
import { envolverFormularioInline } from "@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard";
import { cardPathClassForDesign,cardShellClassForDesign } from "@/app/types/gobernanza/support/gobernanzaCardDesignTypes";
import type { EndpointSection,EndpointSpec,ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Loader2,Play,RefreshCw,Search,Settings2,Shield,ShieldCheck } from "lucide-react";
import React, { useMemo } from "react";
export type { EndpointActor, EndpointSection, EndpointSpec, FieldSpec, FieldType, HttpMethod, ParametrosGobernanzaProps } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
export default function ParametrosGobernanza(props: ParametrosGobernanzaProps) {
    const estado = useParametrosGobernanza(props);
    const { lockedSection, enableCardDesignEditor, singleFormInline, RULES_ENDPOINT_IDS, cardDesignQueryParam, effectiveOperacionesHub, isRulesMode, compactShell, activeSection, setActiveSection, endpointModal, setEndpointModal, cardDesignById, updateCardDesignForEndpoint, endpointSearch, setEndpointSearch, loadingData, realtimeSyncing, realtimeConnected, running, reglasHerenciaSyncBusy, crearReglasJerarquiaSyncing, endpointDisponibleParaScope, saPuedeSincronizarJerarquia, availableEndpoints, sectionCounts, endpointsBySection, endpointNavItems, designRouteEndpoint, inlineModuloResolved, useModuloInlineFlow, esModuloPoliticaBypass, esModuloPoliticasRuntime, esModuloPoliticaEspecial, inlineModuloMenu, esFormularioHojaPublicado, clearDesignRoute, sincronizarReglasPermUsuarioTenantGlobal, hydrateData, getFieldValue, clearEndpointModalForm, runEndpoint, sincronizarJerarquiaReglasGlobalesCrear, tenantUpdateTargets, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects, saFilterByEndpoint, tenantGlobalActor } = estado;
    const vista = useParametrosGobernanzaVista(estado);
    const { pageTitle, pageDescription, stats, encabezadoModulo, obtenerAyudaReglaDios, capacidadesDe } = vista;
    const gobernanzaFlowHelpContextValue = useMemo(() => ({
        renderHelpExtra: (endpointId: string) => {
            const ayuda = obtenerAyudaReglaDios(endpointId);
            return ayuda ? <DiosReglaAccesoFullHelpSection {...ayuda}/> : null;
        },
    }), [obtenerAyudaReglaDios]);
    const renderHerenciaAsociadaDetalle = (endpointId: string): React.ReactElement | null => <GobernanzaHerenciaAsociadaDetalle endpointId={endpointId}/>;
    const renderPermisosBuilder = (endpoint: EndpointSpec) => <GobernanzaPermisosBuilder endpoint={endpoint}/>;
    const renderHerenciaSelectionBuilder = (endpoint: EndpointSpec) => <GobernanzaHerenciaSelectionBuilder endpoint={endpoint}/>;
    const renderFormResultSlot = (endpoint: EndpointSpec) => <GobernanzaFormResultSlot endpoint={endpoint}/>;
    const renderFormFieldsInner = (endpoint: EndpointSpec, opts?: {
        omitGenericFields?: boolean;
    }) => (<GobernanzaFormFieldsInner endpoint={endpoint} opts={opts}/>);
    const renderForm = (endpoint: EndpointSpec) => {
        const { endpointOperativo, validacionTab, validacionInline, formularioComponentResuelto, omitGenericFields,
            endpointSyncDios, runningSync, mostrarSincJerarquiaReglasGlobales, esPropio, disposicion } = vista.describirFormulario(endpoint);
        const formLayout = (<ParametrosGobernanzaModalFormLayout {...disposicion} extraToolbar={endpointSyncDios ? (<Button type="button" variant="outline" size="sm" disabled={runningSync} className={DIOS_REGLA_BTN_ACTIVO} title="Crea o sincroniza la regla DIOS con todas las vistas activas, securityPlatform true y sin políticas runtime (solo JWT tenantSuperAdmin sin corporativo)." onClick={() => vista.sincronizarReglaDios(endpointSyncDios, endpointOperativo.id)}>
              {runningSync ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
              Sincronizar regla DIOS (todas las vistas activas)
            </Button>) : null} onExecute={() => runEndpoint(endpointOperativo)} onClearForm={() => clearEndpointModalForm(endpointOperativo)} clearFormReplacement={endpoint.id === 'perm-usuario-tenant-global' ? (<Button type="button" variant="outline" disabled={reglasHerenciaSyncBusy || loadingData} title="Llama GET admin/tenant/global?sincronizar=true para alinear herencias con reglas en servidor; luego recarga datos (árbol, listar reglas, herencias del TG) y marca checks según parametrización de usuarios seleccionados." onClick={() => void sincronizarReglasPermUsuarioTenantGlobal()}>
              {reglasHerenciaSyncBusy ? (<Loader2 className="mr-2 h-4 w-4 animate-spin"/>) : (<RefreshCw className="mr-2 h-4 w-4"/>)}
              Sincronizacion de reglas
            </Button>) : mostrarSincJerarquiaReglasGlobales ? (<>
              <Button type="button" variant="outline" disabled={crearReglasJerarquiaSyncing || loadingData || !saPuedeSincronizarJerarquia} title={vista.tituloSincronizarJerarquia} onClick={() => void sincronizarJerarquiaReglasGlobalesCrear()}>
                {crearReglasJerarquiaSyncing ? (<Loader2 className="mr-2 h-4 w-4 animate-spin"/>) : (<RefreshCw className="mr-2 h-4 w-4"/>)}
                Sincronizar jerarquía y reglas
              </Button>
              <GobernanzaDiffPadreDialog estado={estado}/>
            </>) : undefined} resultSlot={esPropio ? undefined : renderFormResultSlot(endpointOperativo)}>
        {renderFormFieldsInner(endpointOperativo, { omitGenericFields })}
      </ParametrosGobernanzaModalFormLayout>);
        if (validacionInline) {
            return envolverFormularioInline({
                validacion: validacionInline,
                endpoint: endpointOperativo,
                embeddedApiForm: formLayout,
                renderTenantForm: (props) => (<GobernanzaTenantFormByEndpoint endpoint={props.endpoint} embeddedApiForm={props.embeddedApiForm} formularioComponent={formularioComponentResuelto
                        ?? validacionTab?.formularioComponent
                        ?? inlineModuloMenu.config.formularioComponent} capabilities={capacidadesDe(props.endpoint)}/>),
                renderPermisosForm: (props) => (<GobernanzaPermisosFormByEndpoint endpoint={props.endpoint} embeddedApiForm={props.embeddedApiForm} formularioComponent={formularioComponentResuelto ?? inlineModuloMenu.config.formularioComponent}/>),
                renderReglasForm: (props) => (<GobernanzaReglasFormByEndpoint endpoint={props.endpoint} embeddedApiForm={props.embeddedApiForm} formularioComponent={formularioComponentResuelto ?? inlineModuloMenu.config.formularioComponent}/>),
            });
        }
        if (RULES_ENDPOINT_IDS.has(endpointOperativo.id)) {
            return (<GobernanzaReglasFormByEndpoint endpoint={endpointOperativo} embeddedApiForm={formLayout} capabilities={capacidadesDe(endpointOperativo)}/>);
        }
        if (endpointOperativo.section === 'tenant') {
            return (<GobernanzaTenantFormByEndpoint endpoint={endpointOperativo} embeddedApiForm={formLayout} capabilities={capacidadesDe(endpointOperativo)}/>);
        }
        return formLayout;
    };
    const renderDesignPanel = (endpoint: EndpointSpec) => {
        const { design, readOnly, capabilities } = vista.disenoDe(endpoint);
        return (<GobernanzaCardDesignForm endpoint={endpoint} value={design} onChange={(next) => updateCardDesignForEndpoint(endpoint.id, next)} readOnly={readOnly} capabilities={capabilities} embeddedApiForm={renderForm(endpoint)}/>);
    };
    const activeSectionMeta = SECTION_META[activeSection];
    const ActiveSectionIcon = activeSectionMeta.icon;
    const moduloDinamicoInline = useModuloInlineFlow && inlineModuloResolved ? (<GobernanzaModuloDinamico variant="operational" menuLayout={effectiveOperacionesHub || activeSection !== 'tenant' ? 'tabs' : 'grid'} menuState={inlineModuloMenu} paginaComponent="ParametrosGobernanza" renderForm={renderForm} getCapabilities={capacidadesDe} getAuditoria={(ep) => getGobernanzaAuditoriaSpec(ep, getFieldValue)} hideTabsWhenSingleForm={!effectiveOperacionesHub && esFormularioHojaPublicado} menuOnly={false} hideSubmenuHeader={effectiveOperacionesHub} hideParametrizarMenu={effectiveOperacionesHub}/>) : null;
    const esModuloTenant = inlineModuloResolved?.slug === GOBERNANZA_MODULO_TENANT.slug;
    const tipoConsulta = tipoConsultaTenant(props.tipoSection, esModuloTenant);
    const endpointActivoId = inlineModuloMenu.activeEndpoint?.id ?? '';
    const tenantSugerido = tipoConsulta === 'reglas'
        ? String(saFilterByEndpoint[endpointActivoId] || tenantGlobalActor?.tenantSuperAdminId || '').trim()
        : tipoConsulta === 'herencias' ? saDeAlcanceElegido(getFieldValue(endpointActivoId, 'tenantGlobal')) : getFieldValue('tenant-actualizar-global', 'id');
    const accionesModulo = tipoConsulta && tenantUpdateTargets.length ? (<ConsultaTenantAcciones tipo={tipoConsulta} tenants={tenantUpdateTargets} jerarquia={tenantSuperAdminsJerarquiaCounters} selects={tenantGlobalSelects} tenantSugerido={tenantSugerido}/>) : null;
    const _ctxValue = construirContextoGobernanza(estado, {
        renderHerenciaAsociadaDetalle,
        renderHerenciaSelectionBuilder,
        renderPermisosBuilder,
    });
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
      {compactShell && (useModuloInlineFlow || esModuloPoliticaEspecial) ? (<GobernanzaModuloOperativoShell {...encabezadoModulo} onRefreshMenu={() => inlineModuloMenu.refreshMenu()} onReloadData={() => void hydrateData({ force: true })} reloadingData={loadingData || realtimeSyncing} realtimeConnected={realtimeConnected} onRealtimeClick={vista.avisarEstadoTiempoReal} showNvlRestrictionsHelp={esModuloTenant} acciones={accionesModulo}>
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
            {enableCardDesignEditor && !useModuloInlineFlow ? (<ParametrosGobernanzaEndpointDesignMenu endpoints={endpointNavItems} designQueryParam={cardDesignQueryParam} canEditDesign={(ep) => capacidadesDe(ep).canEditCardDesign}/>) : null}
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
                        actorLabel: etiquetaActorGobernanza(endpoint.actor),
                        shellClassName: enableCardDesignEditor ? cardShellClassForDesign(endpoint.id, cardDesignById) : undefined,
                        pathClassName: enableCardDesignEditor ? cardPathClassForDesign(endpoint.id, cardDesignById) : undefined,
                        spanClassName: endpoint.method === 'GET' ? 'md:col-span-2 xl:col-span-3' : undefined,
                        onConfigure: setEndpointModal,
                        onExecute: vista.ejecutarDesdeTarjeta,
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
                        <Badge variant="outline" className="rounded-md">{etiquetaActorGobernanza(endpoint.actor)}</Badge>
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
                      <GovernedButton actionId={governanceEndpointActionId(endpoint.id)} onClick={() => vista.ejecutarDesdeTarjeta(endpoint)} disabled={!!running[endpoint.id] || !disponible}>
                        {running[endpoint.id] ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Play className="mr-2 h-4 w-4"/>}
                        Ejecutar
                      </GovernedButton>
                    </div>
                  </CardContent>
                </Card>);
                })}
          </div>)}
      </div>)}

      <GobernanzaHerenciaDialogos estado={estado} />

      {!useModuloInlineFlow ? (<Dialog open={vista.dialogoDisenoAbierto} onOpenChange={(open) => {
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

      <Dialog open={vista.modalEndpointAbierto} onOpenChange={(open) => { if (!open) vista.cerrarModalEndpoint(); }}>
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
