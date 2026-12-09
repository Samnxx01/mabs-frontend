import { Database, Radio, Activity, Timer } from 'lucide-react';
import CronosSyncHijosTab from './tenant-db-cronos-sync-hijos/CronosSyncHijosTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useTenantDbManager } from './hooks/useTenantDbManager';
import { TenantDbEncabezado } from './components/tenant-db-manager/TenantDbEncabezado';
import { TenantDbConexionesTab } from './components/tenant-db-manager/TenantDbConexionesTab';
import { TenantDbSincronizacionTab } from './components/tenant-db-manager/TenantDbSincronizacionTab';
import { TenantDbPoolTab } from './components/tenant-db-manager/TenantDbPoolTab';
import { TenantDbConexionDialog } from './components/tenant-db-manager/TenantDbConexionDialog';
import { TenantDbSyncDialog } from './components/tenant-db-manager/TenantDbSyncDialog';
import { TenantDbSyncDatosDialog } from './components/tenant-db-manager/TenantDbSyncDatosDialog';
import { TenantDbEstadoSyncDialog } from './components/tenant-db-manager/TenantDbEstadoSyncDialog';
import { TenantDbSyncManualDialog } from './components/tenant-db-manager/TenantDbSyncManualDialog';
import { TenantDbSyncMasivoDialog } from './components/tenant-db-manager/TenantDbSyncMasivoDialog';
import { TenantDbAvisoOcultasDialog } from './components/tenant-db-manager/TenantDbAvisoOcultasDialog';
import { TenantDbRemoverSyncDialog } from './components/tenant-db-manager/TenantDbRemoverSyncDialog';
import { TenantDbSyncDialogLegado } from './components/tenant-db-manager/TenantDbSyncDialogLegado';
import { TenantDbParametrizacionDialog } from './components/tenant-db-manager/TenantDbParametrizacionDialog';



export default function TenantDbManager() {
  const {
    navigate,
    metricasMigracion,
    cargarConfigs,
    cargarPool,
    handleGuardarConexion,
    abrirDlgNuevaConexion,
    abrirDlgEditarConexion,
    handleAbrirParametrizacion,
    contenedoresActualesTenant,
    nombresExistentesTenant,
    handleCrearContenedor,
    handleSeleccionarEmpresa,
    handleSeleccionarContenedor,
    configsPadreDelContenedor,
    debeOcultarSelectorPadre,
    contenedorSeleccionadoActual,
    syncAutoSourceCandidates,
    syncSourceCandidates,
    coleccionesYaSincronizadas,
    coleccionesNuevasDetectadas,
    syncCollectionsFiltradas,
    syncMasivoItemsFiltrados,
    handleDesactivar,
    handleCambiarEntorno,
    handleProbarConectividad,
    abrirDlgSync,
    cargarColeccionesSync,
    handleGuardarSync,
    abrirDlgSyncMasivo,
    iniciarSyncMasivo,
    cancelarSyncMasivo,
    cerrarDlgSyncMasivo,
    handleRemoverSync,
    confirmarRemoverSync,
    resolveSourceConfigIdFromCol,
    handleRevisarNovedades,
    handleGuardarSyncConfig,
    handleAbrirSyncDatos,
    handlePreviewSyncDatos,
    handleEjecutarSyncDatos,
    toggleExpand,
    configs,
    loading,
    saving,
    connectivityLoadingId,
    dlgConexion,
    setDlgConexion,
    form,
    setForm,
    showUri,
    setShowUri,
    dialogoConexionModo,
    setDialogoConexionModo,
    setConfigEditando,
    dbOptions,
    setDbOptions,
    dbLoading,
    setDbLoading,
    dbModoNueva,
    setDbModoNueva,
    tenantSeleccionado,
    expandedRows,
    syncFiltroPorConfig,
    setSyncFiltroPorConfig,
    novedadesPorConfig,
    novedadesLoadingId,
    dlgSync,
    setDlgSync,
    syncForm,
    setSyncForm,
    syncSaving,
    syncCollections,
    syncCollectionsLoading,
    syncCollectionBusqueda,
    setSyncCollectionBusqueda,
    syncManualLoading,
    dlgSyncDatos,
    setDlgSyncDatos,
    syncDataTarget,
    syncDataForm,
    setSyncDataForm,
    syncPreview,
    setSyncPreview,
    syncPreviewLoading,
    dlgSyncManual,
    setDlgSyncManual,
    dlgEstadoSync,
    setDlgEstadoSync,
    estadoSyncConfig,
    dlgRemoverSync,
    setDlgRemoverSync,
    removerSyncTarget,
    setRemoverSyncTarget,
    removerSyncDropCollection,
    setRemoverSyncDropCollection,
    removerSyncLoading,
    setRemoverSyncLoading,
    dlgSyncMasivo,
    syncMasivoTarget,
    syncMasivoItems,
    syncMasivoBusqueda,
    setSyncMasivoBusqueda,
    syncMasivoSeleccionadas,
    setSyncMasivoSeleccionadas,
    avisoSyncOcultas,
    setAvisoSyncOcultas,
    syncMasivoRunning,
    pool,
    poolLoading,
    esSuperAdmin,
    tenantsDisponibles,
    tenantsLoading,
    contenedoresPorTenant,
    contenedoresVisibles,
    apisDominios,
    dlgParametrizacion,
    setDlgParametrizacion,
    tenantParaParametrizar,
    setTenantParaParametrizar,
    formContenedor,
    setFormContenedor,
    nombreContenedorSeleccionado,
    setNombreContenedorSeleccionado,
    parametrizacionLoading,
    resolverConfigId,
  } = useTenantDbManager();

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <Dialog open onOpenChange={(next) => { if (!next) navigate(-1); }}>
      <DialogContent className="flex max-h-[95dvh] w-[min(97vw,90rem)] max-w-none flex-col overflow-y-auto p-4 sm:p-6">
        <DialogTitle className="sr-only">Conexiones de BD por Tenant</DialogTitle>
    <div className="space-y-6">
      {/* Header */}
      <TenantDbEncabezado cargarConfigs={cargarConfigs} abrirDlgNuevaConexion={abrirDlgNuevaConexion} loading={loading} esSuperAdmin={esSuperAdmin} />

      <Tabs defaultValue="conexiones">
        <TabsList>
          <TabsTrigger value="conexiones">
            <Database className="w-4 h-4 mr-2" />
            Conexiones
          </TabsTrigger>
          <TabsTrigger value="sync">
            <Radio className="w-4 h-4 mr-2" />
            Sincronización
          </TabsTrigger>
          <TabsTrigger value="cronos-sync-hijos">
            <Timer className="w-4 h-4 mr-2" />
            Cronos / jerarquía
          </TabsTrigger>
          <TabsTrigger value="pool" onClick={cargarPool}>
            <Activity className="w-4 h-4 mr-2" />
            Pool / Watchers
          </TabsTrigger>
        </TabsList>

        {/* ── TAB: CONEXIONES ── */}
        <TenantDbConexionesTab abrirDlgNuevaConexion={abrirDlgNuevaConexion} abrirDlgEditarConexion={abrirDlgEditarConexion} handleDesactivar={handleDesactivar} handleCambiarEntorno={handleCambiarEntorno} handleProbarConectividad={handleProbarConectividad} configs={configs} loading={loading} connectivityLoadingId={connectivityLoadingId} esSuperAdmin={esSuperAdmin} resolverConfigId={resolverConfigId} />

        {/* ── TAB: SINCRONIZACIÓN ── */}
        <TenantDbSincronizacionTab abrirDlgSync={abrirDlgSync} abrirDlgSyncMasivo={abrirDlgSyncMasivo} handleRemoverSync={handleRemoverSync} handleRevisarNovedades={handleRevisarNovedades} handleAbrirSyncDatos={handleAbrirSyncDatos} toggleExpand={toggleExpand} configs={configs} connectivityLoadingId={connectivityLoadingId} expandedRows={expandedRows} syncFiltroPorConfig={syncFiltroPorConfig} setSyncFiltroPorConfig={setSyncFiltroPorConfig} novedadesPorConfig={novedadesPorConfig} novedadesLoadingId={novedadesLoadingId} syncManualLoading={syncManualLoading} resolverConfigId={resolverConfigId} />

        {/* ── TAB: CRONOS SYNC HIJOS ── */}
        <TabsContent value="cronos-sync-hijos" className="mt-4">
          <CronosSyncHijosTab esSuperAdmin={esSuperAdmin} />
        </TabsContent>

        {/* ── TAB: POOL / WATCHERS ── */}
        <TenantDbPoolTab metricasMigracion={metricasMigracion} cargarPool={cargarPool} abrirDlgSync={abrirDlgSync} configs={configs} pool={pool} poolLoading={poolLoading} resolverConfigId={resolverConfigId} />
      </Tabs>

      {/* ── DIALOG: Nueva conexión ── */}
      <TenantDbConexionDialog handleGuardarConexion={handleGuardarConexion} handleAbrirParametrizacion={handleAbrirParametrizacion} handleSeleccionarEmpresa={handleSeleccionarEmpresa} handleSeleccionarContenedor={handleSeleccionarContenedor} configsPadreDelContenedor={configsPadreDelContenedor} debeOcultarSelectorPadre={debeOcultarSelectorPadre} contenedorSeleccionadoActual={contenedorSeleccionadoActual} saving={saving} dlgConexion={dlgConexion} setDlgConexion={setDlgConexion} form={form} setForm={setForm} showUri={showUri} setShowUri={setShowUri} dialogoConexionModo={dialogoConexionModo} setDialogoConexionModo={setDialogoConexionModo} setConfigEditando={setConfigEditando} dbOptions={dbOptions} setDbOptions={setDbOptions} dbLoading={dbLoading} setDbLoading={setDbLoading} dbModoNueva={dbModoNueva} setDbModoNueva={setDbModoNueva} esSuperAdmin={esSuperAdmin} tenantsDisponibles={tenantsDisponibles} tenantsLoading={tenantsLoading} contenedoresPorTenant={contenedoresPorTenant} contenedoresVisibles={contenedoresVisibles} />

      {/* ── DIALOG: Configurar sync de colección ── */}
      <TenantDbSyncDialog syncAutoSourceCandidates={syncAutoSourceCandidates} syncSourceCandidates={syncSourceCandidates} coleccionesYaSincronizadas={coleccionesYaSincronizadas} coleccionesNuevasDetectadas={coleccionesNuevasDetectadas} syncCollectionsFiltradas={syncCollectionsFiltradas} cargarColeccionesSync={cargarColeccionesSync} handleGuardarSyncConfig={handleGuardarSyncConfig} tenantSeleccionado={tenantSeleccionado} dlgSync={dlgSync} setDlgSync={setDlgSync} syncForm={syncForm} setSyncForm={setSyncForm} syncSaving={syncSaving} syncCollections={syncCollections} syncCollectionsLoading={syncCollectionsLoading} syncCollectionBusqueda={syncCollectionBusqueda} setSyncCollectionBusqueda={setSyncCollectionBusqueda} setSyncPreview={setSyncPreview} resolverConfigId={resolverConfigId} />

      <TenantDbSyncDatosDialog resolveSourceConfigIdFromCol={resolveSourceConfigIdFromCol} handlePreviewSyncDatos={handlePreviewSyncDatos} handleEjecutarSyncDatos={handleEjecutarSyncDatos} configs={configs} syncManualLoading={syncManualLoading} dlgSyncDatos={dlgSyncDatos} setDlgSyncDatos={setDlgSyncDatos} syncDataTarget={syncDataTarget} syncDataForm={syncDataForm} setSyncDataForm={setSyncDataForm} syncPreview={syncPreview} syncPreviewLoading={syncPreviewLoading} setDlgSyncManual={setDlgSyncManual} resolverConfigId={resolverConfigId} />

      <TenantDbEstadoSyncDialog resolveSourceConfigIdFromCol={resolveSourceConfigIdFromCol} handleAbrirSyncDatos={handleAbrirSyncDatos} configs={configs} dlgEstadoSync={dlgEstadoSync} setDlgEstadoSync={setDlgEstadoSync} estadoSyncConfig={estadoSyncConfig} pool={pool} resolverConfigId={resolverConfigId} />

      <TenantDbSyncManualDialog syncDataForm={syncDataForm} setSyncDataForm={setSyncDataForm} dlgSyncManual={dlgSyncManual} setDlgSyncManual={setDlgSyncManual} />

      <TenantDbSyncMasivoDialog syncMasivoItemsFiltrados={syncMasivoItemsFiltrados} iniciarSyncMasivo={iniciarSyncMasivo} cancelarSyncMasivo={cancelarSyncMasivo} cerrarDlgSyncMasivo={cerrarDlgSyncMasivo} dlgSyncMasivo={dlgSyncMasivo} syncMasivoTarget={syncMasivoTarget} syncMasivoItems={syncMasivoItems} syncMasivoBusqueda={syncMasivoBusqueda} setSyncMasivoBusqueda={setSyncMasivoBusqueda} syncMasivoSeleccionadas={syncMasivoSeleccionadas} setSyncMasivoSeleccionadas={setSyncMasivoSeleccionadas} syncMasivoRunning={syncMasivoRunning} />

      <TenantDbAvisoOcultasDialog iniciarSyncMasivo={iniciarSyncMasivo} avisoSyncOcultas={avisoSyncOcultas} setAvisoSyncOcultas={setAvisoSyncOcultas} />

      <TenantDbRemoverSyncDialog confirmarRemoverSync={confirmarRemoverSync} dlgRemoverSync={dlgRemoverSync} setDlgRemoverSync={setDlgRemoverSync} removerSyncTarget={removerSyncTarget} setRemoverSyncTarget={setRemoverSyncTarget} removerSyncDropCollection={removerSyncDropCollection} setRemoverSyncDropCollection={setRemoverSyncDropCollection} removerSyncLoading={removerSyncLoading} setRemoverSyncLoading={setRemoverSyncLoading} />

      <TenantDbSyncDialogLegado handleGuardarSync={handleGuardarSync} tenantSeleccionado={tenantSeleccionado} dlgSync={dlgSync} setDlgSync={setDlgSync} syncForm={syncForm} setSyncForm={setSyncForm} syncSaving={syncSaving} />

      {/* ── DIALOG: Parametrización de contenedores ── */}
      <TenantDbParametrizacionDialog contenedoresActualesTenant={contenedoresActualesTenant} nombresExistentesTenant={nombresExistentesTenant} handleCrearContenedor={handleCrearContenedor} apisDominios={apisDominios} dlgParametrizacion={dlgParametrizacion} setDlgParametrizacion={setDlgParametrizacion} tenantParaParametrizar={tenantParaParametrizar} setTenantParaParametrizar={setTenantParaParametrizar} formContenedor={formContenedor} setFormContenedor={setFormContenedor} nombreContenedorSeleccionado={nombreContenedorSeleccionado} setNombreContenedorSeleccionado={setNombreContenedorSeleccionado} parametrizacionLoading={parametrizacionLoading} />
    </div>
      </DialogContent>
    </Dialog>
  );

}
