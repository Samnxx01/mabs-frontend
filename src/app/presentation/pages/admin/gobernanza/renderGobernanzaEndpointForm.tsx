import { useParametrosGobernanza } from '@/app/hooks/useParametrosGobernanza';
import { governanceEndpointActionId,TENANT_GOVERNANCE_ACTION_IDS } from "@/app/presentation/actions";
import { ParametrosGobernanzaModalFormLayout } from "@/app/presentation/pages/admin/gobernanza/ParametrosGobernanzaModalFormLayout";
import { GobernanzaPermisosFormByEndpoint } from "@/app/presentation/pages/admin/gobernanza/permisos-forms";
import { GobernanzaReglasFormByEndpoint } from "@/app/presentation/pages/admin/gobernanza/reglas-forms";
import { GobernanzaTenantFormByEndpoint } from "@/app/presentation/pages/admin/gobernanza/tenant-forms";
import { DIOS_REGLA_BTN_ACTIVO } from "@/app/services/gobernanza/support/diosReglaButtonStyles";
import { computeGobernanzaEndpointCapabilities } from "@/app/services/gobernanza/support/gobernanzaEndpointCapabilities";
import { envolverFormularioInline,validarGobernanzaModuloInline } from "@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard";
import { tieneFormularioComponentResuelto } from "@/app/services/gobernanza/support/gobernanzaModuloMenuMappers";
import { ENDPOINTS } from "@/app/services/gobernanza/support/parametrosGobernanzaEndpoints";
import { esEndpointCreacionSaDocumento } from "@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints";
import type { EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Loader2,RefreshCw } from "lucide-react";
import React from "react";
type FormContext = Pick<ReturnType<typeof useParametrosGobernanza>,
  'resolveAccionMenuDesdeEndpointTab' |
  'resolveEndpointInlineDesdeMenu' |
  'useModuloInlineFlow' |
  'inlineModuloResolved' |
  'inlineModuloMenu' |
  'effectiveOperacionesHub' |
  'diosReglasDisponibleModal' |
  'modoSoloLecturaReglasDios' |
  'actualizarReglasGlobalesSoloLectura' |
  'diosReglaDiosExecuteDisabledReason' |
  'running' |
  'actorEsTenantSuperAdmin' |
  'inlineModuloValidacion' |
  'crearReglasJerarquiaSyncing' |
  'DIOS_REGLAS_ENDPOINT_IDS' |
  'diosReglaDiosExecuteButtonClassName' |
  'puedeMostrarToolbarSincronizarDios' |
  'runEndpoint' |
  'clearEndpointModalForm' |
  'reglasHerenciaSyncBusy' |
  'loadingData' |
  'sincronizarReglasPermUsuarioTenantGlobal' |
  'saPuedeSincronizarJerarquia' |
  'saJerarquiaPosicion' |
  'sincronizarJerarquiaReglasGlobalesCrear' |
  'showDiffPadreModal' |
  'diffPadreData' |
  'setShowDiffPadreModal' |
  'setDiffPoliticasSel' |
  'diffPoliticasSel' |
  'setDiffVistasSel' |
  'diffVistasSel' |
  'aplicandoDiffPadre' |
  'aplicarDiffPoliticasPadre' |
  'gobernanzaCapabilityContext' |
  'RULES_ENDPOINT_IDS'
> & {
  inlineExecuteLabel: (endpoint: EndpointSpec) => string;
  renderFormResultSlot: (endpoint: EndpointSpec) => React.ReactElement;
  renderFormFieldsInner: (endpoint: EndpointSpec, opts?: { omitGenericFields?: boolean }) => React.ReactElement;
};

export function renderGobernanzaEndpointForm(context: FormContext, endpoint: EndpointSpec) {
 const { resolveAccionMenuDesdeEndpointTab, resolveEndpointInlineDesdeMenu, useModuloInlineFlow, inlineModuloResolved, inlineModuloMenu, effectiveOperacionesHub, diosReglasDisponibleModal, modoSoloLecturaReglasDios, actualizarReglasGlobalesSoloLectura, diosReglaDiosExecuteDisabledReason, running, actorEsTenantSuperAdmin, inlineModuloValidacion, inlineExecuteLabel, crearReglasJerarquiaSyncing, DIOS_REGLAS_ENDPOINT_IDS, diosReglaDiosExecuteButtonClassName, puedeMostrarToolbarSincronizarDios, runEndpoint, clearEndpointModalForm, reglasHerenciaSyncBusy, loadingData, sincronizarReglasPermUsuarioTenantGlobal, saPuedeSincronizarJerarquia, saJerarquiaPosicion, sincronizarJerarquiaReglasGlobalesCrear, showDiffPadreModal, diffPadreData, setShowDiffPadreModal, setDiffPoliticasSel, diffPoliticasSel, setDiffVistasSel, diffVistasSel, aplicandoDiffPadre, aplicarDiffPoliticasPadre, renderFormResultSlot, renderFormFieldsInner, gobernanzaCapabilityContext, RULES_ENDPOINT_IDS } = context;

        const accionTab = resolveAccionMenuDesdeEndpointTab(endpoint);
        const endpointOperativo = resolveEndpointInlineDesdeMenu(endpoint);
        const validacionTab = useModuloInlineFlow && inlineModuloResolved
            ? validarGobernanzaModuloInline({
                config: {
                    ...inlineModuloMenu.config,
                    formularioComponent: accionTab?.formularioComponent ?? inlineModuloMenu.config.formularioComponent,
                    menuPath: accionTab?.menuPath ?? inlineModuloMenu.config.menuPath,
                    rutaId: accionTab?.rutaId ?? inlineModuloMenu.config.rutaId,
                },
                activeEndpoint: endpointOperativo,
                menuEndpointIds: inlineModuloMenu.endpoints.map((e) => e.id),
                menuDesdeApi: inlineModuloMenu.menuDesdeApi,
                menuLoading: inlineModuloMenu.menuLoading,
                paginaComponent: 'ParametrosGobernanza',
                accionMenu: accionTab,
                operacionesHub: effectiveOperacionesHub,
            })
            : null;
        const endpointSyncDios = ENDPOINTS.find((e) => e.id === 'tenant-actualizar-dios-reglas');
        const disponibleModal = diosReglasDisponibleModal(endpointOperativo);
        const ejecutarSoloLecturaDios = modoSoloLecturaReglasDios(endpointOperativo);
        const ejecutarSoloLecturaActualizarGlobales = endpointOperativo.id === 'tenant-actualizar-global-reglas' && actualizarReglasGlobalesSoloLectura();
        const ejecutarDeshabilitado = ejecutarSoloLecturaDios || ejecutarSoloLecturaActualizarGlobales;
        const ejecutarDeshabilitadoRazon = ejecutarSoloLecturaDios
            ? diosReglaDiosExecuteDisabledReason
            : ejecutarSoloLecturaActualizarGlobales
                ? 'Jerarquía con corporativo en tenantJerarquiaCounter: solo consulta en tu rama, sin PUT desde este flujo.'
                : undefined;
        const runningSync = !!running['tenant-actualizar-dios-reglas'];
        const runningMain = !!running[endpointOperativo.id];
        const esModalReglasGlobalesCrearOActualizar = endpointOperativo.id === 'tenant-crear-global-reglas' || endpointOperativo.id === 'tenant-actualizar-global-reglas';
        /** Visible con JWT tenantSuperAdmin (crear POST y actualizar PUT). El API puede exigir corporativo en counters. */
        const mostrarSincJerarquiaReglasGlobales = esModalReglasGlobalesCrearOActualizar && actorEsTenantSuperAdmin();
        const esModuloInlineParametrizado = useModuloInlineFlow && Boolean(validacionTab ?? inlineModuloValidacion);
        const formularioComponentResuelto = accionTab?.formularioComponent
            ?? validacionTab?.formularioComponent
            ?? inlineModuloMenu.config.formularioComponent
            ?? null;
        const omitGenericFields = tieneFormularioComponentResuelto({ formularioComponent: formularioComponentResuelto })
            && endpointOperativo.fields.length === 0;
        const formLayout = (<ParametrosGobernanzaModalFormLayout path={endpointOperativo.path} showApiPath={!useModuloInlineFlow && endpointOperativo.id !== 'tenant-global-actualizar-propio'} executeLabel={endpointOperativo.id === 'tenant-global-actualizar-propio'
                ? 'Guardar cambios'
                : useModuloInlineFlow
                    ? inlineExecuteLabel(endpointOperativo)
                    : 'Ejecutar'} executeActionId={esEndpointCreacionSaDocumento(endpointOperativo.id) ? TENANT_GOVERNANCE_ACTION_IDS.CREATE_TENANT_USER : governanceEndpointActionId(endpointOperativo.id)} actorLabel={endpointOperativo.actor} running={runningMain ||
                (endpointOperativo.id === 'tenant-crear-dios-reglas' && runningSync) ||
                (esModalReglasGlobalesCrearOActualizar && crearReglasJerarquiaSyncing)} disponible={disponibleModal} executeDisabled={ejecutarDeshabilitado} executeDisabledReason={ejecutarDeshabilitadoRazon} executeButtonClassName={DIOS_REGLAS_ENDPOINT_IDS.has(endpointOperativo.id) ? diosReglaDiosExecuteButtonClassName : undefined} extraToolbar={puedeMostrarToolbarSincronizarDios(endpointOperativo) && endpointSyncDios ? (<Button type="button" variant="outline" size="sm" disabled={runningSync} className={DIOS_REGLA_BTN_ACTIVO} title="Crea o sincroniza la regla DIOS con todas las vistas activas, securityPlatform true y sin políticas runtime (solo JWT tenantSuperAdmin sin corporativo)." onClick={() => void runEndpoint(endpointSyncDios, {
                    diosSyncCompleta: true,
                    diosFormSourceId: endpointOperativo.id,
                })}>
              {runningSync ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
              Sincronizar regla DIOS (todas las vistas activas)
            </Button>) : null} onExecute={() => runEndpoint(endpointOperativo)} onClearForm={() => clearEndpointModalForm(endpointOperativo)} clearFormReplacement={endpoint.id === 'perm-usuario-tenant-global' ? (<Button type="button" variant="outline" disabled={reglasHerenciaSyncBusy || loadingData} title="Llama GET admin/tenant/global?sincronizar=true para alinear herencias con reglas en servidor; luego recarga datos (árbol, listar reglas, herencias del TG) y marca checks según parametrización de usuarios seleccionados." onClick={() => void sincronizarReglasPermUsuarioTenantGlobal()}>
              {reglasHerenciaSyncBusy ? (<Loader2 className="mr-2 h-4 w-4 animate-spin"/>) : (<RefreshCw className="mr-2 h-4 w-4"/>)}
              Sincronizacion de reglas
            </Button>) : mostrarSincJerarquiaReglasGlobales ? (<>
              <Button type="button" variant="outline" disabled={crearReglasJerarquiaSyncing || loadingData || !saPuedeSincronizarJerarquia} title={saJerarquiaPosicion.esRaizPrimera
                    ? 'SA raíz primaria: sincroniza counters global y reglas con lo parametrizado'
                    : saJerarquiaPosicion.esHijo
                        ? `SA hijo (padre: ${saJerarquiaPosicion.codigoPadre}): muestra lo que le falta parametrizar respecto a la regla del SA padre`
                        : 'No disponible: el tenant no ocupa posición de raíz primaria ni de hijo en tenantJerarquiaCounter'} onClick={() => void sincronizarJerarquiaReglasGlobalesCrear()}>
                {crearReglasJerarquiaSyncing ? (<Loader2 className="mr-2 h-4 w-4 animate-spin"/>) : (<RefreshCw className="mr-2 h-4 w-4"/>)}
                Sincronizar jerarquía y reglas
              </Button>
              {showDiffPadreModal && diffPadreData && (<Dialog open={showDiffPadreModal} onOpenChange={(open) => { if (!open)
                    setShowDiffPadreModal(false); }}>
                  <DialogContent className="max-w-xl">
                    <DialogHeader>
                      <DialogTitle>
                        Diff SA padre → hijo (padre: {diffPadreData.codigoPadre})
                      </DialogTitle>
                    </DialogHeader>

                    {/* Sección políticas runtime */}
                    <div className="mb-3">
                      <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                        Políticas runtime faltantes ({diffPadreData.totalFaltantes})
                      </p>
                      {diffPadreData.faltanEnHijo.length === 0 ? (<p className="text-xs text-success">El hijo ya tiene todas las políticas del padre.</p>) : (<>
                          <div className="flex gap-2 mb-1">
                            <button type="button" className="text-xs underline" onClick={() => setDiffPoliticasSel(new Set(diffPadreData.faltanEnHijo.map((p) => p.id)))}>
                              Todas
                            </button>
                            <button type="button" className="text-xs underline" onClick={() => setDiffPoliticasSel(new Set())}>
                              Ninguna
                            </button>
                          </div>
                          <div className="max-h-40 overflow-y-auto space-y-1 border rounded p-2">
                            {diffPadreData.faltanEnHijo.map((p) => (<label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer">
                                <input type="checkbox" checked={diffPoliticasSel.has(p.id)} onChange={(e) => {
                                setDiffPoliticasSel((prev) => {
                                    const next = new Set(prev);
                                    if (e.target.checked)
                                        next.add(p.id);
                                    else
                                        next.delete(p.id);
                                    return next;
                                });
                            }}/>
                                <span>
                                  <strong>{p.codigo || p.id}</strong>
                                  {p.dominio && <span className="text-muted-foreground"> · {p.dominio}</span>}
                                  {p.efecto && <span className={p.efecto === 'ALLOW' ? ' text-success' : ' text-destructive'}> · {p.efecto}</span>}
                                </span>
                              </label>))}
                          </div>
                        </>)}
                    </div>

                    {/* Sección vistas (recurso) */}
                    <div className="mb-3">
                      <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                        Vistas faltantes en regla del hijo ({diffPadreData.totalVistasHijoLeFaltan ?? 0})
                      </p>
                      {(diffPadreData.faltanVistas ?? []).length === 0 ? (<p className="text-xs text-success">El hijo ya tiene todas las vistas del padre.</p>) : (<>
                          <div className="flex gap-2 mb-1">
                            <button type="button" className="text-xs underline" onClick={() => setDiffVistasSel(new Set((diffPadreData.faltanVistas ?? []).map((v) => v.id)))}>
                              Todas
                            </button>
                            <button type="button" className="text-xs underline" onClick={() => setDiffVistasSel(new Set())}>
                              Ninguna
                            </button>
                          </div>
                          <div className="max-h-40 overflow-y-auto space-y-1 border rounded p-2">
                            {(diffPadreData.faltanVistas ?? []).map((v) => (<label key={v.id} className="flex items-center gap-2 text-xs cursor-pointer">
                                <input type="checkbox" checked={diffVistasSel.has(v.id)} onChange={(e) => {
                                setDiffVistasSel((prev) => {
                                    const next = new Set(prev);
                                    if (e.target.checked)
                                        next.add(v.id);
                                    else
                                        next.delete(v.id);
                                    return next;
                                });
                            }}/>
                                <span>
                                  <strong>{v.name || v.id}</strong>
                                  {v.path && <span className="text-muted-foreground"> · {v.path}</span>}
                                </span>
                              </label>))}
                          </div>
                        </>)}
                    </div>

                    <div className="flex justify-end gap-2 mt-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setShowDiffPadreModal(false)}>
                        Cancelar
                      </Button>
                      <Button type="button" size="sm" disabled={aplicandoDiffPadre || (!diffPoliticasSel.size && !diffVistasSel.size)} onClick={() => void aplicarDiffPoliticasPadre()}>
                        {aplicandoDiffPadre ? <Loader2 className="mr-1 h-3 w-3 animate-spin"/> : null}
                        Aplicar selección ({diffPoliticasSel.size}P + {diffVistasSel.size}V)
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>)}
            </>) : undefined} resultSlot={endpointOperativo.id === 'tenant-global-actualizar-propio' ? undefined : renderFormResultSlot(endpointOperativo)}>
        {renderFormFieldsInner(endpointOperativo, { omitGenericFields })}
      </ParametrosGobernanzaModalFormLayout>);
        if (esModuloInlineParametrizado && (validacionTab ?? inlineModuloValidacion)) {
            return envolverFormularioInline({
                validacion: validacionTab ?? inlineModuloValidacion!,
                endpoint: endpointOperativo,
                embeddedApiForm: formLayout,
                renderTenantForm: (props) => (<GobernanzaTenantFormByEndpoint endpoint={props.endpoint} embeddedApiForm={props.embeddedApiForm} formularioComponent={formularioComponentResuelto
                        ?? validacionTab?.formularioComponent
                        ?? inlineModuloMenu.config.formularioComponent} capabilities={computeGobernanzaEndpointCapabilities(props.endpoint, gobernanzaCapabilityContext)}/>),
                renderPermisosForm: (props) => (<GobernanzaPermisosFormByEndpoint endpoint={props.endpoint} embeddedApiForm={props.embeddedApiForm} formularioComponent={formularioComponentResuelto ?? inlineModuloMenu.config.formularioComponent}/>),
                renderReglasForm: (props) => (<GobernanzaReglasFormByEndpoint endpoint={props.endpoint} embeddedApiForm={props.embeddedApiForm} formularioComponent={formularioComponentResuelto ?? inlineModuloMenu.config.formularioComponent}/>),
            });
        }
        if (RULES_ENDPOINT_IDS.has(endpointOperativo.id)) {
            return (<GobernanzaReglasFormByEndpoint endpoint={endpointOperativo} embeddedApiForm={formLayout} capabilities={computeGobernanzaEndpointCapabilities(endpointOperativo, gobernanzaCapabilityContext)}/>);
        }
        if (endpointOperativo.section === 'tenant') {
            return (<GobernanzaTenantFormByEndpoint endpoint={endpointOperativo} embeddedApiForm={formLayout} capabilities={computeGobernanzaEndpointCapabilities(endpointOperativo, gobernanzaCapabilityContext)}/>);
        }
        return formLayout;

}
