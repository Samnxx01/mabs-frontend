import { crearManejadoresFormulario } from '@/app/hooks/gobernanza/formulario/crearManejadoresFormulario';
import Precarga from '@/app/presentation/components/common/Precarga';
import { rutasPendientesSincronizar } from '@/app/services/gobernanza/conteosGobernanza';
import {
herenciasDeUsuario,
resumenHerenciaExistente,
resumenJwtActor,
soloTenantGlobalesReales,
tenantsDeHerencias,
unirOpcionesHerencia
} from '@/app/services/gobernanza/formulario/camposTenant';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2,RefreshCw } from 'lucide-react';
import React from 'react';
import type { CamposGobernanza } from './GobernanzaCamposTypes';
import { GobernanzaReglaDiosFields } from './GobernanzaReglaDiosFields';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import {
getEntityId,
isTenantSuperAdminScopeOption,
renderTenantGlobalSelectOptionGroups,
type HeredaGlobalOption
} from './parametrosGobernanzaPureHelpers';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import { renderCampoDiosPermisos } from './renderCampoDiosPermisos';
import { renderCampoNivelRegla } from './renderCampoNivelRegla';
import { renderCampoTenant } from './renderCampoTenant';

export const GobernanzaFormFieldsInner: React.FC<{
  endpoint: EndpointSpec;
  opts?: { omitGenericFields?: boolean };
}> = ({ endpoint, opts }) => {
  const {
    catalogItems,
    catalogItemsLoaded,
    catalogSeedRunning,
    contextos,
    herenciaAsociadaDataByEndpoint,
    herenciaAsociadaOptionsByEndpoint,
    herenciasExistentesPorTG,
    herenciasPorUsuario,
    herenciasUsuario,
    jerarquiaSaCounters,
    loadingData,
    loadingHerenciasPorUsuario,
    loadingUsuarios,
    politicasRuntimeCatalog,
    ruleCatalog,
    rutasJerarquia,
    saFilterByEndpoint,
    suiteSelByEndpoint,
    syncInfoByEndpoint,
    tenantActualizarPrefillLoading,
    tenantCorpErrorByEndpoint,
    tenantCorpLoadingByEndpoint,
    tenantFilterByEndpoint,
    tenantGlobalActor,
    tenantGlobalSelects,
    tenantGlobales,
    tenantSuperAdminsJerarquiaCounters,
    usuariosDestinoSel,
    usuariosDisponibles,
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
    ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA,
    TENANT_SUPERADMIN_SCOPE_PREFIX,
    saJerarquiaConCorporativo,
    tenantActualizarLoadedIdRef,
    tenantActualizarLabelsRef,
    tenantUpdateTargets,
    dominioPorSaMap,
    setDeltaByEndpoint,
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
    resolveSaJerarquiaMetasVisibles,
    fetchHerenciasAsociadasByTenantGlobal,
    fetchHerenciasConReglasParaTenant,
    fetchTenantCorporativosByGlobal,
    renderHerenciaAsociadaDetalle,
    renderHerenciaSelectionBuilder,
    renderPermisosBuilder,
    buildDiosReglaSaMetasMap,
    cargarUsuariosParaEndpoint,
    cargarHerenciasPorUsuario,
    actualizarReglasGlobalesSoloLectura,
    consultaReglasGlobalesRamaCorporativo,
    diosReglaAlcanceFormularioEditable,
    endpointDisponibleParaScope,
    findReglaJerarquiaPorSa,
    handleCatalogSeedDefaults,
    limpiarActualizarReglasAlCambiarSa,
    permiteReglaDiosEnActualizarReglasGlobales,
    politicaRuntimeId,
    politicaRuntimeLabel,
    refreshReglasCatalogoPorSaActualizar,
    reglaSinTenantGlobalMaterializado,
    resolveDominioTenatPorSa,
    resolveSaIdCanonicoParaReglas,
    seleccionarReglaJerarquiaPorSaActualizar,
    seleccionarReglaParametrizadaPorTenantActualizar,
    sincronizarContextoTenantGlobalPermUsuario,
    toggleReglaPoliticaRuntime,
    applyHerenciaAsociadaSelection,
    applyPermAdminTenantGlobalSelection,
    applyRuleToForm,
    applySuiteCatalogSelection,
    aplicarUsuariosDesdeJerarquiaRef,
    actorEsTenantCorporativoScope,
    actorEsTenantGlobalScope,
    actorEsTenantSuperAdmin,
  } = useParametrosGobernanzaCtx();
  const [filtroRutasDios, setFiltroRutasDios] = React.useState('');
  const manejadores = crearManejadoresFormulario(endpoint, {
    setFieldValue,
    setHerenciaAsociadaOptionsByEndpoint,
    setHerenciaAsociadaDataByEndpoint,
    fetchHerenciasAsociadasByTenantGlobal,
    applyHerenciaAsociadaSelection,
    fetchHerenciasConReglasParaTenant,
    setVistasDesactivarSeleccion,
    setUsuariosDestinoSel,
    sincronizarContextoTenantGlobalPermUsuario,
    setCatalogSelectionFor,
    setDiosReglaUsuariosPorTenantFor,
    setPermisos,
    aplicarUsuariosDesdeJerarquiaRef,
    cargarUsuariosParaEndpoint,
    herenciaAsociadaDataByEndpoint,
    resolveSaIdCanonicoParaReglas,
    setSaFilterByEndpoint,
    limpiarActualizarReglasAlCambiarSa,
    refreshReglasCatalogoPorSaActualizar,
    actualizarReglasGlobalesSoloLectura,
    seleccionarReglaJerarquiaPorSaActualizar,
    getTenantGlobalesOpcionesPorSaActualizar,
    setTenantFilterByEndpoint,
    seleccionarReglaParametrizadaPorTenantActualizar,
    setDeltaByEndpoint,
    setReglasPoliticasRuntimeSel,
    herenciasExistentesPorTG,
    cargarHerenciasPorUsuario,
    tenantGlobalSelects,
    tenantGlobalActor,
    ruleCatalog,
    herenciasUsuario,
    setSuiteSelByEndpoint,
  });

  const campos: CamposGobernanza = { catalogItems, catalogItemsLoaded, catalogSeedRunning, contextos, herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, herenciasExistentesPorTG, herenciasPorUsuario, herenciasUsuario, jerarquiaSaCounters, loadingData, loadingHerenciasPorUsuario, loadingUsuarios, politicasRuntimeCatalog, ruleCatalog, rutasJerarquia, saFilterByEndpoint, suiteSelByEndpoint, syncInfoByEndpoint, tenantActualizarPrefillLoading, tenantCorpErrorByEndpoint, tenantCorpLoadingByEndpoint, tenantFilterByEndpoint, tenantGlobalActor, tenantGlobalSelects, tenantGlobales, tenantSuperAdminsJerarquiaCounters, usuariosDestinoSel, usuariosDisponibles, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, TENANT_SUPERADMIN_SCOPE_PREFIX, saJerarquiaConCorporativo, tenantActualizarLoadedIdRef, tenantActualizarLabelsRef, tenantUpdateTargets, dominioPorSaMap, setDeltaByEndpoint, setHerenciaAsociadaDataByEndpoint, setHerenciaAsociadaOptionsByEndpoint, setReglasPoliticasRuntimeSel, setSaFilterByEndpoint, setSuiteSelByEndpoint, setSyncInfoByEndpoint, setTenantFilterByEndpoint, setUsuariosDestinoSel, setVistasDesactivarSeleccion, setCatalogSelectionFor, setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor, setFieldValue, setPermisos, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, getFieldValue, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciaGlobalOpcionesParaTG, getHerenciasUsuariosSeleccionadosParaPermUsuario, getPermisosCatalog, getReglasPoliticasRuntimeSel, getReglasFiltradasPorTenant, getTenantCorporativoOptions, getTenantGlobalOptions, getTenantGlobalOptionsForPermUsuario, getTenantGlobalesOpcionesPorSaActualizar, getCorporativoByHerencia, getCorporativosDelTG, resolveSaJerarquiaMetasVisibles, fetchHerenciasAsociadasByTenantGlobal, fetchHerenciasConReglasParaTenant, fetchTenantCorporativosByGlobal, renderHerenciaAsociadaDetalle, renderHerenciaSelectionBuilder, renderPermisosBuilder, buildDiosReglaSaMetasMap, cargarUsuariosParaEndpoint, cargarHerenciasPorUsuario, actualizarReglasGlobalesSoloLectura, consultaReglasGlobalesRamaCorporativo, diosReglaAlcanceFormularioEditable, endpointDisponibleParaScope, findReglaJerarquiaPorSa, handleCatalogSeedDefaults, limpiarActualizarReglasAlCambiarSa, permiteReglaDiosEnActualizarReglasGlobales, politicaRuntimeId, politicaRuntimeLabel, refreshReglasCatalogoPorSaActualizar, reglaSinTenantGlobalMaterializado, resolveDominioTenatPorSa, resolveSaIdCanonicoParaReglas, seleccionarReglaJerarquiaPorSaActualizar, seleccionarReglaParametrizadaPorTenantActualizar, sincronizarContextoTenantGlobalPermUsuario, toggleReglaPoliticaRuntime, applyHerenciaAsociadaSelection, applyPermAdminTenantGlobalSelection, applyRuleToForm, applySuiteCatalogSelection, aplicarUsuariosDesdeJerarquiaRef, actorEsTenantCorporativoScope, actorEsTenantGlobalScope, actorEsTenantSuperAdmin, endpoint, opts, filtroRutasDios, setFiltroRutasDios, manejadores };

  return (    <>
      {(PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) || endpoint.id === 'perm-admin-tenant-global') ? (
        <div className="rounded-md border border-info/20 bg-info/10 p-3 text-xs text-foreground">
          <p className="mb-2 font-medium">Estado de sincronización del catálogo</p>
          {(() => {
            const sync = syncInfoByEndpoint[endpoint.id];
            if (!sync) return <p>Selecciona tenant y ejecuta validacion para ver rutas faltantes.</p>;
            const resumen = sync?.sincronizacionResumen || {};
            const permitida = sync?.sincronizacionPermitida;
            const rows = Array.isArray(sync?.sincronizacion) ? sync.sincronizacion : [];
            const pendientes = rutasPendientesSincronizar(rows);
            return (
              <div className="space-y-2">
                <p>
                  Permiso sincronizacion: <span className="font-semibold">{permitida ? 'HABILITADA (tenantSuperAdmin)' : 'SOLO DIAGNOSTICO'}</span>
                </p>
                <p>
                  Contextos: <span className="font-semibold">{Number(resumen?.contextos || rows.length || 0)}</span> | Sincronizados:{' '}
                  <span className="font-semibold">{Number(resumen?.contextosSincronizados || 0)}</span> | Rutas activas:{' '}
                  <span className="font-semibold">{Number(resumen?.rutasActivasTotal || 0)}</span> | Pendientes:{' '}
                  <span className="font-semibold">{pendientes}</span>
                </p>
                {rows.length ? (
                  <div className="max-h-36 overflow-auto rounded border border-info/20 bg-card p-2 text-[11px] text-foreground">
                    {rows.map((r: any, idx: number) => (
                      <div key={`${r?.tenantGlobal || 'tg'}-${r?.tenantCorporativo || 'tc'}-${idx}`} className="mb-2 border-b border-border/80 pb-1 last:mb-0 last:border-b-0">
                        <p>
                          TG: <span className="font-mono">{String(r?.tenantGlobal || '-')}</span> | TC:{' '}
                          <span className="font-mono">{String(r?.tenantCorporativo || '-')}</span> | Faltantes:{' '}
                          <span className="font-semibold">{Number(r?.rutasNoAgregadasTotal || 0)}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })()}
        </div>
      ) : null}
      {endpoint.id === 'perm-listar-herencias' ? (() => {
        const tenantOptions = getTenantGlobalOptions(endpoint.id);
        const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
        const resumenJwt = resumenJwtActor(tenantGlobalActor);
        const herenciaSelected = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
        const herenciaOptions = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
        const herenciaById = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
        const tenantCorpError = String(tenantCorpErrorByEndpoint[endpoint.id] || '').trim();
        const tenantCorpSel = getFieldValue(endpoint.id, 'tenantCorporativo').trim();
        const corpOptionsListar = getTenantCorporativoOptions(endpoint.id);
        const tgEsMongoReal = Boolean(tenantGlobalSelected) && !isTenantSuperAdminScopeOption(tenantGlobalSelected);
        return (
          <div className="space-y-3">
            <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] leading-snug text-muted-foreground">
              Elige la rama Tenant SuperAdmin o un tenant global. Los permisos y acciones se validan en servidor según{' '}
              <code className="rounded bg-muted px-1">tenantjerarquiacounters</code> (sin mostrar rangos jerárquicos al usuario).
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label>Tenant global / rama SuperAdmin</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={tenantGlobalSelected}
                  onChange={(e) => manejadores.alCambiarTenantListarHerencias(e)}
                >
                  <option value="">
                    Sin filtro TG/SA explícito en la URL (el servidor aplica solo el alcance del JWT)
                  </option>
                  {renderTenantGlobalSelectOptionGroups(
                    tenantOptions,
                    resolveSaJerarquiaMetasVisibles(endpoint.id),
                  )}
                </select>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  Si ves el mismo nombre o correo más de una vez, no es un duplicado: cada fila es un{' '}
                  <span className="font-medium text-foreground">Tenant SuperAdmin distinto</span> (código SA-0001,
                  SA-0002, sufijo …id). Un usuario puede administrar varias ramas. Los TG (SA-0002-TG-0004…) son
                  tenants globales bajo esa rama.
                </p>
                {resumenJwt ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {resumenJwt}
                  </p>
                ) : null}
              </div>
              <div>
                <Label>Herencia asociada</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm disabled:opacity-50"
                  value={herenciaSelected}
                  onChange={(e) => manejadores.alCambiarHerenciaListada(e, herenciaById)}
                  disabled={!tenantGlobalSelected}
                >
                  <option value="">
                    {!tenantGlobalSelected
                      ? 'Opcional: elige un TG o un SA del combo para filtrar'
                      : herenciaOptions.length
                      ? 'Todas las herencias del ámbito seleccionado'
                      : 'Sin herencia persistida: elige una regla del catálogo ([REGLA CAT])'}
                  </option>
                  {herenciaOptions.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
                </select>
                {tenantCorpError ? (
                  <p className="mt-1 text-xs text-destructive-foreground">
                    Error cargando herencias: {tenantCorpError}
                  </p>
                ) : null}
              </div>
            </div>
            {tgEsMongoReal ? (
              <div>
                <Label>Tenant corporativo (opcional · query GET)</Label>
                <select
                  className="mt-1 h-10 w-full max-w-lg rounded-md border border-input px-3 text-sm"
                  value={tenantCorpSel}
                  onChange={(e) => setFieldValue(endpoint.id, 'tenantCorporativo', e.target.value)}
                >
                  <option value="">Todos los corporativos permitidos para ese TG</option>
                  {corpOptionsListar.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Si eliges uno, el GET envía <code className="rounded bg-muted px-1">tenantCorporativo</code> y el servidor filtra
                  herencias de ese corporativo (validado contra tu jerarquía).
                </p>
              </div>
            ) : null}
            {renderHerenciaAsociadaDetalle(endpoint.id)}
          </div>
        );
      })() : null}
      {endpoint.id === 'perm-admin-tenant-global-listar' ? (() => {
        const tenantOptions = soloTenantGlobalesReales(getTenantGlobalOptions(endpoint.id));
        const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
        const herenciaSelected = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
        const herenciaOptions = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
        const herenciaById = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
        return (
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Tenant global</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={tenantGlobalSelected}
                onChange={(e) => manejadores.alCambiarTenantListarAsignaciones(e)}
              >
                <option value="">Todos los tenant globales del contexto JWT</option>
                {tenantOptions.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <Label>Herencia asociada (visual)</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={herenciaSelected}
                onChange={(e) => manejadores.alCambiarHerenciaVisual(e, herenciaById)}
                disabled={!tenantGlobalSelected}
              >
                <option value="">
                  {!tenantGlobalSelected
                    ? 'Selecciona tenant global primero'
                    : herenciaOptions.length
                    ? 'Selecciona herencia asociada'
                    : 'Sin herencias asociadas'}
                </option>
                {herenciaOptions.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
              </select>
            </div>
            {renderHerenciaAsociadaDetalle(endpoint.id)}
          </div>
        );
      })() : null}
      {(endpoint.id === 'perm-admin-tenant-global-desactivar' || endpoint.id === 'perm-admin-tenant-global-eliminar') ? (() => {
        const tenantOptions = getTenantGlobalOptions(endpoint.id);
        const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
        const herenciaSelected = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
        const herenciaOptions = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
        const herenciaById = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
        return (
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Tenant global</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={tenantGlobalSelected}
                onChange={(e) => manejadores.alCambiarTenantBaja(e)}
              >
                <option value="">Selecciona tenant global</option>
                {tenantOptions.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <Label>Herencia asociada</Label>
              {!tenantGlobalSelected ? (
                <p className="mt-2 text-xs text-muted-foreground">Selecciona tenant global primero</p>
              ) : herenciaOptions.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">Sin herencias asociadas</p>
              ) : (
                <div className="mt-1 max-h-48 overflow-y-auto rounded-md border border-input divide-y">
                  {herenciaOptions.map((h) => (
                    <label
                      key={h.id}
                      className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-muted/50 ${herenciaSelected === h.id ? 'bg-muted' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`herencia-${endpoint.id}`}
                        value={h.id}
                        checked={herenciaSelected === h.id}
                        onChange={() => manejadores.alElegirHerenciaBaja(h, herenciaById)}
                        className="accent-primary"
                      />
                      <span className="flex-1 truncate">{h.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {renderHerenciaAsociadaDetalle(endpoint.id)}
          </div>
        );
      })() : null}
      {endpoint.id === 'corp-crear-catalogo' ? (
        <div className="rounded-md border border-success/20 bg-success/10 p-3 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-success-foreground font-medium">
              CLIENTE y EMPLEADO se crean automáticamente al guardar si aún no existen.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={catalogSeedRunning}
              onClick={() => void handleCatalogSeedDefaults()}
              className="shrink-0 text-xs"
            >
              {catalogSeedRunning ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />}
              Inicializar defaults
            </Button>
          </div>
          {catalogItemsLoaded && catalogItems.length > 0 && (
            <div className="space-y-1">
              {catalogItems.filter((c) => c.esDefault).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {catalogItems.filter((c) => c.esDefault).map((c) => (
                    <span key={c.iud} className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-muted-foreground font-mono">
                      🔒 {c.tipo_comprador} <span className="text-muted-foreground/90">({c.sigla})</span>
                    </span>
                  ))}
                </div>
              )}
              {catalogItems.filter((c) => !c.esDefault).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {catalogItems.filter((c) => !c.esDefault).map((c) => (
                    <span key={c.iud} className="inline-flex items-center gap-1 rounded bg-card border border-border px-2 py-0.5 text-foreground font-mono">
                      {c.tipo_comprador} <span className="text-muted-foreground/90">({c.sigla})</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}
      {!opts?.omitGenericFields ? endpoint.fields.map((field) => {
        for (const renderCampo of [renderCampoDiosPermisos, renderCampoTenant, renderCampoNivelRegla]) {
          const contenido = renderCampo(campos, field);
          if (contenido !== undefined) return contenido;
        }
        return null;
      }) : null}
      {/* ── Selectores según scope: SA ve TenantGlobal, TG ve Herencia + Corporativo ── */}
      {endpoint.id === 'perm-usuario-tenant-global' ? (() => {
        const esSA = actorEsTenantSuperAdmin();
        const esTG = actorEsTenantGlobalScope();

        if (esSA) {
          const tgOptionsAll: HeredaGlobalOption[] = tenantGlobales.map((t) => ({ id: t.id, label: t.label }));
          const tsaSelected = getFieldValue(endpoint.id, 'tenantGlobalScope').trim() || String(tgOptionsAll[0]?.id || '');
          const herenciasPorUsuario = getHerenciasUsuariosSeleccionadosParaPermUsuario(tsaSelected);
          const herenciasYReglasTenant = getHeredaOptionsPermitidasPorTenantGlobal(tsaSelected);
          const herenciaParamOptions = unirOpcionesHerencia(herenciasYReglasTenant, herenciasPorUsuario);
          const herenciaSel = getFieldValue(endpoint.id, 'heredaGlobal').trim();
          const suitesConJerarquia = herenciaParamOptions.map((h) => ({ _id: h.id, name: h.label }));
          const usuariosDestinoOk = (usuariosDestinoSel[endpoint.id] || []).length > 0;
          return (
            <div className="space-y-2">
              <div>
                <Label>TenantGlobal *</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={tsaSelected}
                  onChange={(e) => manejadores.alCambiarTgPermisoListado(e)}
                >
                  <option value="">Selecciona tenantGlobal</option>
                  {tgOptionsAll.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                </select>
              </div>
              <div>
                <Label className="mt-2 block">Herencia parametrizada</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={herenciaSel}
                  disabled={!tsaSelected || !usuariosDestinoOk || herenciaParamOptions.length === 0}
                  onChange={(e) => manejadores.alElegirHerenciaParametrizada(e, tsaSelected)}
                >
                  <option value="">
                    {!tsaSelected
                      ? 'Selecciona tenantGlobal primero'
                      : !usuariosDestinoOk
                      ? 'Selecciona al menos un usuario destino'
                      : herenciaParamOptions.length
                      ? 'Selecciona herencia global o regla (techo de vistas)'
                      : 'Sin herencias ni reglas para este tenant — recarga datos o sincroniza reglas'}
                  </option>
                  {suitesConJerarquia.map((suite) => (
                    <option key={getEntityId(suite)} value={getEntityId(suite)}>{suite.name}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tsaSelected
                    ? 'Incluye documentos herenciaGlobal del tenant y reglas del catálogo (GET listar reglas). Si solo hay reglas, elige una para usarla como techo; los checks puedes marcarlos después.'
                    : 'Selecciona tenantGlobal para resolver su catálogo y luego filtrar por suite.'}
                </p>
              </div>
            </div>
          );
        }
        if (esTG) {
          const herenciasTG = getHerenciaGlobalOpcionesParaTG();
          const corporativosDelTG = getCorporativosDelTG();
          const heredaSelVal = getFieldValue(endpoint.id, 'heredaGlobal').trim();
          const corpSelVal = getFieldValue(endpoint.id, 'tenantCorporativoScope').trim();
          const loadingCorp = !!tenantCorpLoadingByEndpoint[endpoint.id];
          const corpError = String(tenantCorpErrorByEndpoint[endpoint.id] || '').trim();
          const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
          return (
            <div className="space-y-2">
              <div>
                <Label>Herencia de referencia (techo)</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={heredaSelVal}
                  onChange={(e) => setFieldValue(endpoint.id, 'heredaGlobal', e.target.value)}
                >
                  <option value="">{herenciasTG.length ? 'Selecciona herencia (opcional)' : 'Sin herencias asignadas'}</option>
                  {herenciasTG.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">Opcional: limita vistas/acciones al techo de tu herenciaGlobal.</p>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label>TenantCorporativo *</Label>
                  {tgId && (
                    <button
                      type="button"
                      className="text-xs text-info-foreground hover:underline disabled:opacity-50"
                      disabled={loadingCorp}
                      onClick={() => fetchTenantCorporativosByGlobal(endpoint.id, tgId)}
                    >
                      {loadingCorp ? <Precarga variante="linea" mensaje="Cargando" /> : 'Recargar'}
                    </button>
                  )}
                </div>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={corpSelVal}
                  disabled={loadingCorp}
                  onChange={(e) => manejadores.alCambiarCorporativoDestino(e, tgId)}
                >
                  <option value="">
                    {loadingCorp ? 'Cargando corporativos...' : corporativosDelTG.length ? 'Selecciona corporativo' : 'Sin corporativos disponibles'}
                  </option>
                  {corporativosDelTG.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
                {corpError && <p className="mt-1 text-xs text-destructive-foreground">{corpError}</p>}
              </div>
            </div>
          );
        }

        return null;
      })() : null}

      {/* ── Panel de usuarios destino ── */}
      {endpoint.id === 'perm-usuario-tenant-global' ? (() => {
        const endpointId = endpoint.id;
        const isTG = actorEsTenantGlobalScope();
        const tgId = isTG
          ? String(tenantGlobalActor?.tenantGlobalId || '').trim()
          : getFieldValue(endpointId, 'tenantGlobalScope').trim();
        const scopeId = isTG
          ? getFieldValue(endpointId, 'tenantCorporativoScope').trim()
          : tgId;
        const disponibles = usuariosDisponibles[endpointId] || [];
        const seleccionados = usuariosDestinoSel[endpointId] || [];
        const cargando = !!loadingUsuarios[endpointId];
        const herenciasDelTG = herenciasExistentesPorTG[tgId] || [];

        if (!scopeId) return null;
        return (
          <div className="rounded-xl border border-info/10 bg-info/60 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-info-foreground">
                Usuarios destino ({seleccionados.length}/{disponibles.length})
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded border border-info/30 bg-card px-2 py-1 text-xs text-info-foreground hover:bg-info/10"
                  onClick={() => setUsuariosDestinoSel((prev) => ({ ...prev, [endpointId]: disponibles.map((u) => u.id) }))}
                  disabled={cargando}
                >Seleccionar todos</button>
                <button
                  type="button"
                  className="rounded border border-input bg-card px-2 py-1 text-xs text-muted-foreground hover:bg-muted/50"
                  onClick={() => setUsuariosDestinoSel((prev) => ({ ...prev, [endpointId]: [] }))}
                  disabled={cargando}
                >Limpiar</button>
                <button
                  type="button"
                  className="rounded border border-border bg-card px-2 py-1 text-xs text-muted-foreground hover:bg-muted/50"
                  onClick={() => {
                    void sincronizarContextoTenantGlobalPermUsuario(endpointId, tgId);
                  }}
                  disabled={cargando}
                >{cargando ? '...' : 'Recargar'}</button>
              </div>
            </div>
            {cargando ? (
              <p className="text-xs text-info-foreground"><Precarga variante="linea" mensaje="Cargando usuarios" /></p>
            ) : disponibles.length === 0 ? (
              <p className="text-xs text-muted-foreground">No hay usuarios disponibles.</p>
            ) : (
              <div className="max-h-48 overflow-auto rounded-md border border-info/20 bg-card p-2 space-y-2">
                {disponibles.map((u) => {
                  const herenciasUsu = herenciasDeUsuario(herenciasDelTG, u.id);
                  const tieneHerencia = herenciasUsu.length > 0;
                  return (
                    <div key={u.id} className="space-y-1">
                      <label className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={seleccionados.includes(u.id)}
                          onChange={(e) => manejadores.alMarcarUsuarioDestino(e, u, endpointId)}
                        />
                        <span className="flex-1 text-foreground">{u.label}</span>
                        {tieneHerencia && (
                          <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-medium text-warning-foreground">
                            {herenciasUsu.length} herencia{herenciasUsu.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </label>
                      {seleccionados.includes(u.id) && (() => {
                        const hxUsu = herenciasPorUsuario[u.id] || [];
                        const loadingUsu = loadingHerenciasPorUsuario[u.id];
                        const tgsUsu = tenantsDeHerencias(hxUsu);
                        if (loadingUsu) return <p className="ml-5 text-[10px] text-muted-foreground/90"><Precarga variante="linea" mensaje="Validando tenants" /></p>;
                        if (!tgsUsu.length) return null;
                        return (
                          <div className="ml-5 rounded-md border border-success/20 bg-success/10 px-2 py-1.5 space-y-1">
                            <p className="text-[10px] font-semibold text-success-foreground uppercase tracking-wide">
                              Parametrizado en {tgsUsu.length} tenantGlobal{tgsUsu.length > 1 ? 'es' : ''}
                            </p>
                            {tgsUsu.map((tg) => (
                              <div key={tg.id} className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-success-foreground">
                                <span className="font-mono text-success-foreground">{tg.id.slice(-8)}</span>
                                <span className="flex-1 truncate">{tg.label !== tg.id ? tg.label : ''}</span>
                                <span>V:<strong>{tg.vistas}</strong></span>
                                <span>A:<strong>{tg.acciones}</strong></span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                      {tieneHerencia && seleccionados.includes(u.id) && (
                        <div className="ml-5 rounded-md border border-warning/20 bg-warning/10 px-2 py-1.5 space-y-1">
                          <p className="text-[10px] font-semibold text-warning-foreground uppercase tracking-wide">Herencias existentes</p>
                          {herenciasUsu.map((h: any) => {
                            const { hId, vistas, acciones, tgRef, tcRef } = resumenHerenciaExistente(h);
                            return (
                              <div key={hId} className="text-[10px] text-warning-foreground flex flex-wrap gap-x-3 gap-y-0.5">
                                <span>Vistas: <strong>{vistas}</strong></span>
                                <span>Acciones: <strong>{acciones}</strong></span>
                                {tgRef && <span>TG: <strong>{tgRef}</strong></span>}
                                {tcRef && <span>TC: <strong>{tcRef}</strong></span>}
                                <span className="text-warning-foreground font-mono">{hId.slice(-6)}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {seleccionados.length > 1 && (
              <p className="text-xs text-info-foreground font-medium">
                Se crearan {seleccionados.length} documentos de herencia (uno por usuario).
              </p>
            )}
          </div>
        );
      })() : null}
      {endpoint.id === 'perm-usuario-tenant-global' ? renderHerenciaSelectionBuilder(endpoint) : null}
      <GobernanzaReglaDiosFields endpoint={endpoint} filtroRutasDios={filtroRutasDios} setFiltroRutasDios={setFiltroRutasDios} />
    </>
  );
};
