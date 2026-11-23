import React from 'react';
import { useInventarioSkuCatalogoModal } from './hooks/useInventarioSkuCatalogoModal';
import { InventarioSkuCatalogoDialog } from './inventario-sku-catalogo/InventarioSkuCatalogoDialog';
import { InventarioSkuDetalleDialog } from './inventario-sku-catalogo/InventarioSkuDetalleDialog';
import { InventarioSkuReactivarAlert } from './inventario-sku-catalogo/InventarioSkuReactivarAlert';
import { InventarioSkuEliminarAlert } from './inventario-sku-catalogo/InventarioSkuEliminarAlert';
import { InventarioSkuCodigosEliminarAlert } from './inventario-sku-catalogo/InventarioSkuCodigosEliminarAlert';
import { InventarioSkuCodigosMasivoAlert } from './inventario-sku-catalogo/InventarioSkuCodigosMasivoAlert';
import { InventarioSkuCatalogoModalProps } from './hooks/inventarioSkuCatalogoModalTipos';
export type { InventarioSkuCatalogoModalProps } from './hooks/inventarioSkuCatalogoModalTipos';

export default function InventarioSkuCatalogoModal(props: InventarioSkuCatalogoModalProps): React.ReactElement {
  const { open, saving = false, puedeGestionarSku = false, onOpenChange, onSelectSku, onEditSku, onDesactivarSku, onReactivarSku, onGenerarCodigoBarras, onRefresh, onExportarExcel, onImportarExcel, onGenerarCodigosMasivo, onEliminarCodigoBarras } = props;
  const {
    idsInactivos,
    productos,
    isScanRef,
    importInputRef,
    filtroInputRef,
    refocarInputFiltro,
    asignarTipoSeleccionados,
    handleFiltroChange,
    handleExportar,
    handleImportarArchivo,
    tiposDisponibles,
    productosFiltrados,
    toggleSeleccion,
    todosSeleccionados,
    toggleTodos,
    productosSeleccionados,
    tieneCodigoRegistrado,
    productosSeleccionadosSinCodigo,
    productosSeleccionadosConCodigo,
    handleConfirmarEliminarCodigo,
    handleAbrirPreview,
    handleConfirmarGeneracion,
    aplicarUnico,
    handleConfirmarEliminar,
    labelSeleccionados,
    filtro,
    setFiltro,
    tipoFiltro,
    setTipoFiltro,
    estadoFiltro,
    setEstadoFiltro,
    scannerActivo,
    setScannerActivo,
    barcodePreview,
    setBarcodePreview,
    seleccionados,
    setSeleccionados,
    tiposProducto,
    tipoAsignar,
    setTipoAsignar,
    asignandoTipo,
    exportando,
    importando,
    refrescando,
    setRefrescando,
    generandoCodigos,
    resultadoImport,
    setResultadoImport,
    errorImport,
    confirmEliminar,
    setConfirmEliminar,
    confirmReactivar,
    setConfirmReactivar,
    reactivando,
    setReactivando,
    eliminando,
    previewGeneracion,
    setPreviewGeneracion,
    confirmEliminarCodigo,
    setConfirmEliminarCodigo,
    eliminandoCodigo,
  } = useInventarioSkuCatalogoModal(props);

  return (
    <>
      <InventarioSkuCatalogoDialog idsInactivos={idsInactivos} productos={productos} isScanRef={isScanRef} importInputRef={importInputRef} filtroInputRef={filtroInputRef} refocarInputFiltro={refocarInputFiltro} asignarTipoSeleccionados={asignarTipoSeleccionados} handleFiltroChange={handleFiltroChange} handleExportar={handleExportar} handleImportarArchivo={handleImportarArchivo} tiposDisponibles={tiposDisponibles} productosFiltrados={productosFiltrados} toggleSeleccion={toggleSeleccion} todosSeleccionados={todosSeleccionados} toggleTodos={toggleTodos} productosSeleccionados={productosSeleccionados} tieneCodigoRegistrado={tieneCodigoRegistrado} productosSeleccionadosSinCodigo={productosSeleccionadosSinCodigo} productosSeleccionadosConCodigo={productosSeleccionadosConCodigo} handleAbrirPreview={handleAbrirPreview} aplicarUnico={aplicarUnico} labelSeleccionados={labelSeleccionados} filtro={filtro} setFiltro={setFiltro} tipoFiltro={tipoFiltro} setTipoFiltro={setTipoFiltro} estadoFiltro={estadoFiltro} setEstadoFiltro={setEstadoFiltro} scannerActivo={scannerActivo} setScannerActivo={setScannerActivo} setBarcodePreview={setBarcodePreview} seleccionados={seleccionados} setSeleccionados={setSeleccionados} tiposProducto={tiposProducto} tipoAsignar={tipoAsignar} setTipoAsignar={setTipoAsignar} asignandoTipo={asignandoTipo} exportando={exportando} importando={importando} refrescando={refrescando} setRefrescando={setRefrescando} generandoCodigos={generandoCodigos} resultadoImport={resultadoImport} setResultadoImport={setResultadoImport} errorImport={errorImport} setConfirmEliminar={setConfirmEliminar} setConfirmReactivar={setConfirmReactivar} setConfirmEliminarCodigo={setConfirmEliminarCodigo} open={open} saving={saving} puedeGestionarSku={puedeGestionarSku} onOpenChange={onOpenChange} onSelectSku={onSelectSku} onEditSku={onEditSku} onDesactivarSku={onDesactivarSku} onReactivarSku={onReactivarSku} onGenerarCodigoBarras={onGenerarCodigoBarras} onRefresh={onRefresh} onExportarExcel={onExportarExcel} onImportarExcel={onImportarExcel} onGenerarCodigosMasivo={onGenerarCodigosMasivo} onEliminarCodigoBarras={onEliminarCodigoBarras} />

      {/* Dialog de detalles del SKU */}
      <InventarioSkuDetalleDialog refocarInputFiltro={refocarInputFiltro} tieneCodigoRegistrado={tieneCodigoRegistrado} barcodePreview={barcodePreview} setBarcodePreview={setBarcodePreview} />

      {/* Dialog de confirmación de reactivación */}
      <InventarioSkuReactivarAlert refocarInputFiltro={refocarInputFiltro} confirmReactivar={confirmReactivar} setConfirmReactivar={setConfirmReactivar} reactivando={reactivando} setReactivando={setReactivando} onReactivarSku={onReactivarSku} />

      {/* Dialog de confirmación de eliminación */}
      <InventarioSkuEliminarAlert refocarInputFiltro={refocarInputFiltro} handleConfirmarEliminar={handleConfirmarEliminar} confirmEliminar={confirmEliminar} setConfirmEliminar={setConfirmEliminar} eliminando={eliminando} />

      {/* Confirmación de eliminación de códigos de barras */}
      <InventarioSkuCodigosEliminarAlert refocarInputFiltro={refocarInputFiltro} handleConfirmarEliminarCodigo={handleConfirmarEliminarCodigo} confirmEliminarCodigo={confirmEliminarCodigo} setConfirmEliminarCodigo={setConfirmEliminarCodigo} eliminandoCodigo={eliminandoCodigo} />

      {/* Preview de generación masiva de códigos */}
      <InventarioSkuCodigosMasivoAlert refocarInputFiltro={refocarInputFiltro} productosSeleccionados={productosSeleccionados} handleConfirmarGeneracion={handleConfirmarGeneracion} previewGeneracion={previewGeneracion} setPreviewGeneracion={setPreviewGeneracion} />
    </>
  );

}
