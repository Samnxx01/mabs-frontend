import React from 'react';
import { useVentaWompiSecuenciaModal } from './hooks/useVentaWompiSecuenciaModal';
import { VentaTipoReferenciaDialog } from './venta-wompi-secuencia/VentaTipoReferenciaDialog';
import { VentaSecuenciasDialog } from './venta-wompi-secuencia/VentaSecuenciasDialog';
import { VentaResetTodasAlert } from './venta-wompi-secuencia/VentaResetTodasAlert';
import { VentaResetSecuenciaAlert } from './venta-wompi-secuencia/VentaResetSecuenciaAlert';
import { Props } from './hooks/ventaWompiSecuenciaModalTipos';
export type { CodigoReferenciaVenta } from './hooks/ventaWompiSecuenciaModalTipos';

export default function VentaWompiSecuenciaModal(props: Props): React.ReactElement {
  const { open, onOpenChange, codigoRestringido } = props;
  const {
    realtimeConnected,
    opcionesClasificacion,
    tiposModalOpciones,
    esNuevoTipoModal,
    metaTipo,
    sinTiposConfigurados,
    codigoSeleccionadoFormulario,
    sinTipoSeleccionado,
    tipoLimite,
    conLimite,
    esProductosContador,
    tipoSeleccionado,
    etiquetaSeleccionada,
    codigoActivo,
    prefijoTipo,
    filasResumen,
    exportarParametrizacion,
    loadConfig,
    handleCambioTipoReferencia,
    abrirModalTipo,
    handleSeleccionTipoModal,
    esEdicionMismoCodigo,
    previewModalTipo,
    registrarClasificacionPersonalizada,
    guardarTipoDesdeModal,
    capacidadPorDigitos,
    maxRegistrosEfectivo,
    contadorUltimo,
    siguienteEfectivo,
    emisionesHistoricas,
    preview,
    previewTrasReset,
    ejecutarResetSecuencia,
    ejecutarResetTodos,
    ejecutarRecalcularTodos,
    limiteAlcanzado,
    disponibles,
    save,
    codigoSecuencia,
    loading,
    setLoading,
    saving,
    reseteando,
    resetConfirmOpen,
    setResetConfirmOpen,
    resetTodosConfirmOpen,
    setResetTodosConfirmOpen,
    procesandoTodos,
    nuevoTipoOpen,
    setNuevoTipoOpen,
    creandoTipo,
    nuevoTipoDraft,
    setNuevoTipoDraft,
    tipoModalSeleccionado,
    setTipoModalSeleccionado,
    catalogoDocumentos,
    tiposEnriquecidos,
    config,
    setConfig,
    cargandoClasificaciones,
    guardandoClasificacion,
    agregarClasificacionOpen,
    setAgregarClasificacionOpen,
    nuevaClasificacionDraft,
    setNuevaClasificacionDraft,
  } = useVentaWompiSecuenciaModal(props);

  return (
    <>
    <VentaTipoReferenciaDialog opcionesClasificacion={opcionesClasificacion} tiposModalOpciones={tiposModalOpciones} esNuevoTipoModal={esNuevoTipoModal} handleSeleccionTipoModal={handleSeleccionTipoModal} esEdicionMismoCodigo={esEdicionMismoCodigo} previewModalTipo={previewModalTipo} registrarClasificacionPersonalizada={registrarClasificacionPersonalizada} guardarTipoDesdeModal={guardarTipoDesdeModal} nuevoTipoOpen={nuevoTipoOpen} setNuevoTipoOpen={setNuevoTipoOpen} creandoTipo={creandoTipo} nuevoTipoDraft={nuevoTipoDraft} setNuevoTipoDraft={setNuevoTipoDraft} tipoModalSeleccionado={tipoModalSeleccionado} setTipoModalSeleccionado={setTipoModalSeleccionado} cargandoClasificaciones={cargandoClasificaciones} guardandoClasificacion={guardandoClasificacion} agregarClasificacionOpen={agregarClasificacionOpen} setAgregarClasificacionOpen={setAgregarClasificacionOpen} nuevaClasificacionDraft={nuevaClasificacionDraft} setNuevaClasificacionDraft={setNuevaClasificacionDraft} />

    <VentaSecuenciasDialog realtimeConnected={realtimeConnected} metaTipo={metaTipo} sinTiposConfigurados={sinTiposConfigurados} codigoSeleccionadoFormulario={codigoSeleccionadoFormulario} sinTipoSeleccionado={sinTipoSeleccionado} tipoLimite={tipoLimite} conLimite={conLimite} esProductosContador={esProductosContador} tipoSeleccionado={tipoSeleccionado} etiquetaSeleccionada={etiquetaSeleccionada} codigoActivo={codigoActivo} prefijoTipo={prefijoTipo} filasResumen={filasResumen} exportarParametrizacion={exportarParametrizacion} loadConfig={loadConfig} handleCambioTipoReferencia={handleCambioTipoReferencia} abrirModalTipo={abrirModalTipo} capacidadPorDigitos={capacidadPorDigitos} maxRegistrosEfectivo={maxRegistrosEfectivo} contadorUltimo={contadorUltimo} siguienteEfectivo={siguienteEfectivo} emisionesHistoricas={emisionesHistoricas} preview={preview} ejecutarRecalcularTodos={ejecutarRecalcularTodos} limiteAlcanzado={limiteAlcanzado} disponibles={disponibles} save={save} codigoSecuencia={codigoSecuencia} loading={loading} setLoading={setLoading} saving={saving} reseteando={reseteando} setResetConfirmOpen={setResetConfirmOpen} setResetTodosConfirmOpen={setResetTodosConfirmOpen} procesandoTodos={procesandoTodos} creandoTipo={creandoTipo} catalogoDocumentos={catalogoDocumentos} tiposEnriquecidos={tiposEnriquecidos} config={config} setConfig={setConfig} open={open} onOpenChange={onOpenChange} codigoRestringido={codigoRestringido} />

    <VentaResetTodasAlert filasResumen={filasResumen} ejecutarResetTodos={ejecutarResetTodos} resetTodosConfirmOpen={resetTodosConfirmOpen} setResetTodosConfirmOpen={setResetTodosConfirmOpen} procesandoTodos={procesandoTodos} />

    <VentaResetSecuenciaAlert codigoSeleccionadoFormulario={codigoSeleccionadoFormulario} tipoSeleccionado={tipoSeleccionado} etiquetaSeleccionada={etiquetaSeleccionada} codigoActivo={codigoActivo} prefijoTipo={prefijoTipo} contadorUltimo={contadorUltimo} emisionesHistoricas={emisionesHistoricas} preview={preview} previewTrasReset={previewTrasReset} ejecutarResetSecuencia={ejecutarResetSecuencia} reseteando={reseteando} resetConfirmOpen={resetConfirmOpen} setResetConfirmOpen={setResetConfirmOpen} config={config} />
    </>
  );

}
