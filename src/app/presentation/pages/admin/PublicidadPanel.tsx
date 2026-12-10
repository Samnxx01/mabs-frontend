import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import TiposPublicidadDialog from '@/app/presentation/components/admin/TiposPublicidadDialog';
import HomePreviewDialog from '@/app/presentation/components/admin/HomePreviewDialog';
import PublicidadPreviewDialog from '@/app/presentation/components/admin/PublicidadPreviewDialog';
import { obtenerTiposPublicidad } from '@/app/services/contenidoDestacadoService';
import { usePublicidadPanel } from './hooks/usePublicidadPanel';
import { PublicidadEncabezado } from './components/publicidad-panel/PublicidadEncabezado';
import { PublicidadListadoCard } from './components/publicidad-panel/PublicidadListadoCard';
import { PublicidadFormularioDialog } from './components/publicidad-panel/PublicidadFormularioDialog';

export default function PublicidadPanel(): React.ReactElement {
  const {
    etiquetaDeTipo,
    rutaHome,
    activeCount,
    etiquetasExistentes,
    tenantGlobalOptions,
    currentFormRoutes,
    filteredSecurityRoutes,
    filteredDiapoRoutes,
    filteredSeccionRoutes,
    filteredTenantGlobalOptions,
    filteredFormRoutes,
    fetchData,
    handleChange,
    handleFileChange,
    quitarImagenSeleccionada,
    agregarDiapositiva,
    actualizarDiapositiva,
    quitarDiapositiva,
    usaDiapositivas, esSoloTexto,
    selectedRouteValue,
    selectRoute,
    selectSeccionRuta,
    selectButtonLinkRoute,
    editarRegistro,
    abrirNuevo,
    cancelarEdicion,
    handleRenombrarEtiqueta,
    handleEliminar,
    handleSubmit,
    handleToggleEstado,
    data,
    loading,
    error,
    success,
    setSuccess,
    form,
    setForm,
    submitting,
    updatingId,
    securityRoutes,
    tenantSuperAdmins,
    tenantCorporativos,
    buttonRouteSearch,
    setButtonRouteSearch,
    seccionRouteSearch,
    setSeccionRouteSearch,
    diapoRouteSearch,
    setDiapoRouteSearch,
    previewTarget,
    setPreviewTarget,
    tiposPublicidad,
    setTiposPublicidad,
    renombrandoEtiqueta,
    tiposDialogAbierto,
    setTiposDialogAbierto,
    formularioAbierto,
    homePreviewAbierto,
    setHomePreviewAbierto,
    etiquetaNueva,
    setEtiquetaNueva,
    editandoId,
    eliminandoId,
    imagenesActuales,
    tenantGlobalSearch,
    setTenantGlobalSearch,
    formRouteSearch,
    setFormRouteSearch,
  } = usePublicidadPanel();

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <PublicidadEncabezado fetchData={fetchData} abrirNuevo={abrirNuevo} loading={loading} submitting={submitting} setTiposDialogAbierto={setTiposDialogAbierto} />

      {error ? (
        <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div className="flex items-start gap-2 rounded-md border border-success/20 bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      ) : null}

      <div className="grid gap-6">
        <PublicidadListadoCard etiquetaDeTipo={etiquetaDeTipo} activeCount={activeCount} editarRegistro={editarRegistro} handleEliminar={handleEliminar} handleToggleEstado={handleToggleEstado} data={data} loading={loading} submitting={submitting} updatingId={updatingId} setPreviewTarget={setPreviewTarget} setHomePreviewAbierto={setHomePreviewAbierto} eliminandoId={eliminandoId} />

        {/* Alta y edición (incluido el carrusel y sus diapositivas) viven en un modal. */}
        <PublicidadFormularioDialog etiquetasExistentes={etiquetasExistentes} tenantGlobalOptions={tenantGlobalOptions} currentFormRoutes={currentFormRoutes} filteredSecurityRoutes={filteredSecurityRoutes} filteredDiapoRoutes={filteredDiapoRoutes} filteredSeccionRoutes={filteredSeccionRoutes} filteredTenantGlobalOptions={filteredTenantGlobalOptions} filteredFormRoutes={filteredFormRoutes} handleChange={handleChange} handleFileChange={handleFileChange} quitarImagenSeleccionada={quitarImagenSeleccionada} agregarDiapositiva={agregarDiapositiva} actualizarDiapositiva={actualizarDiapositiva} quitarDiapositiva={quitarDiapositiva} usaDiapositivas={usaDiapositivas} esSoloTexto={esSoloTexto} selectedRouteValue={selectedRouteValue} selectRoute={selectRoute} selectSeccionRuta={selectSeccionRuta} selectButtonLinkRoute={selectButtonLinkRoute} cancelarEdicion={cancelarEdicion} handleRenombrarEtiqueta={handleRenombrarEtiqueta} handleSubmit={handleSubmit} setSuccess={setSuccess} form={form} setForm={setForm} submitting={submitting} securityRoutes={securityRoutes} tenantSuperAdmins={tenantSuperAdmins} tenantCorporativos={tenantCorporativos} buttonRouteSearch={buttonRouteSearch} setButtonRouteSearch={setButtonRouteSearch} seccionRouteSearch={seccionRouteSearch} setSeccionRouteSearch={setSeccionRouteSearch} diapoRouteSearch={diapoRouteSearch} setDiapoRouteSearch={setDiapoRouteSearch} tiposPublicidad={tiposPublicidad} renombrandoEtiqueta={renombrandoEtiqueta} formularioAbierto={formularioAbierto} etiquetaNueva={etiquetaNueva} setEtiquetaNueva={setEtiquetaNueva} editandoId={editandoId} imagenesActuales={imagenesActuales} tenantGlobalSearch={tenantGlobalSearch} setTenantGlobalSearch={setTenantGlobalSearch} formRouteSearch={formRouteSearch} setFormRouteSearch={setFormRouteSearch} />
      </div>

      <TiposPublicidadDialog
        open={tiposDialogAbierto}
        onOpenChange={setTiposDialogAbierto}
        onCatalogoActualizado={() => {
          void obtenerTiposPublicidad().then(setTiposPublicidad);
        }}
      />

      <HomePreviewDialog
        open={homePreviewAbierto}
        onOpenChange={setHomePreviewAbierto}
        homePath={rutaHome}
      />

      <PublicidadPreviewDialog
        open={Boolean(previewTarget)}
        onOpenChange={(abierto) => {
          if (!abierto) setPreviewTarget(null);
        }}
        target={previewTarget}
      />
    </section>
  );

}
