import VentaReferenciaDetalleModal from './components/VentaReferenciaDetalleModal';
import PedidosPagination from './components/PedidosPagination';
import AlcancePedidosModal from './components/AlcancePedidosModal';
import React from 'react';
import VentaManualModal from './components/VentaManualModal';
import TercerosCrudModal from './components/TercerosCrudModal';
import { usePedidosAprobadosCarrito } from './hooks/usePedidosAprobadosCarrito';
import { PedidosEncabezado } from './components/pedidos-aprobados/PedidosEncabezado';
import { PedidosResumenCards } from './components/pedidos-aprobados/PedidosResumenCards';
import { PedidosFiltrosPanel } from './components/pedidos-aprobados/PedidosFiltrosPanel';
import { PedidosBarraAcciones } from './components/pedidos-aprobados/PedidosBarraAcciones';
import { PedidosTabla } from './components/pedidos-aprobados/PedidosTabla';
import { PedidosFacturacionMasiva } from './components/pedidos-aprobados/PedidosFacturacionMasiva';
import { PedidosAnularFacturaDialog } from './components/pedidos-aprobados/PedidosAnularFacturaDialog';
import { PedidosEstadosDialog } from './components/pedidos-aprobados/PedidosEstadosDialog';
import { PedidosVentasDialog } from './components/pedidos-aprobados/PedidosVentasDialog';
import { PedidosAuditoriaDialog } from './components/pedidos-aprobados/PedidosAuditoriaDialog';
import { PedidosFacturaPreviewDialog } from './components/pedidos-aprobados/PedidosFacturaPreviewDialog';



export default function PedidosAprobadosCarrito(): React.ReactElement {
  const {
    facturacionMasiva,
    realtimeConnected,
    cargarVentasReferencias,
    cargarAuditorias,
    visualizarFactura,
    descargarFactura,
    cargarEstadosPedido,
    guardarEstadoCatalogo,
    actualizarEstadoPedido,
    cargar,
    toggleExpand,
    reaplicarKardex,
    procesarFacturaElectronica,
    reenviarCorreoFactura,
    cambiarPagina,
    cambiarTamanoPagina,
    onBuscar,
    alcanceOpen,
    setAlcanceOpen,
    pedidos,
    errorPedidos,
    total,
    totalVentasAprobadas,
    totalVentasSinImpuestos,
    totalImpuestosVentas,
    comisionWompi,
    monedaVentas,
    loading,
    busqueda,
    setBusqueda,
    qAplicada,
    pagina,
    tamanoPagina,
    expandidos,
    reaplicandoId,
    facturasElectronicasEnCurso,
    correosFacturaEnCurso,
    facturaLoadingId,
    facturaPreview,
    setFacturaPreview,
    auditoriaOpen,
    setAuditoriaOpen,
    auditorias,
    auditoriaTotal,
    auditoriaLoading,
    auditoriaFiltros,
    setAuditoriaFiltros,
    ventasOpen,
    setVentasOpen,
    ventaDetalleId,
    setVentaDetalleId,
    ventasActualizadasEn,
    ventas,
    ventasTotal,
    ventasLoading,
    ventasFiltros,
    setVentasFiltros,
    ventaManualOpen,
    setVentaManualOpen,
    tercerosOpen,
    setTercerosOpen,
    procesos,
    procesosResumen,
    procesosLoading,
    estadosPedido,
    estadosOpen,
    setEstadosOpen,
    estadosLoading,
    estadoSaving,
    estadosEnCurso,
    estadoForm,
    setEstadoForm,
    anulacionPedido, motivoAnulacion, setMotivoAnulacion, anulando, abrirAnulacion, cerrarAnulacion, confirmarAnulacion,
  } = usePedidosAprobadosCarrito();

  return (
    <div className="container mx-auto max-w-7xl px-3 py-5 text-foreground sm:px-4 sm:py-8">
      <AlcancePedidosModal open={alcanceOpen} onClose={() => setAlcanceOpen(false)} onSaved={() => {}} />
      <PedidosEncabezado realtimeConnected={realtimeConnected} setAlcanceOpen={setAlcanceOpen} total={total} />

      <PedidosResumenCards total={total} totalVentasAprobadas={totalVentasAprobadas} totalVentasSinImpuestos={totalVentasSinImpuestos} totalImpuestosVentas={totalImpuestosVentas} comisionWompi={comisionWompi} monedaVentas={monedaVentas} />

      <PedidosFiltrosPanel procesos={procesos} procesosResumen={procesosResumen} procesosLoading={procesosLoading} />

      <PedidosBarraAcciones cargarVentasReferencias={cargarVentasReferencias} cargarAuditorias={cargarAuditorias} cargarEstadosPedido={cargarEstadosPedido} cargar={cargar} onBuscar={onBuscar} loading={loading} busqueda={busqueda} setBusqueda={setBusqueda} setAuditoriaOpen={setAuditoriaOpen} setVentasOpen={setVentasOpen} setVentaManualOpen={setVentaManualOpen} setTercerosOpen={setTercerosOpen} setEstadosOpen={setEstadosOpen} />

      <PedidosFacturacionMasiva {...facturacionMasiva} />

      <PedidosTabla facturacionMasiva={facturacionMasiva} abrirAnulacion={abrirAnulacion} visualizarFactura={visualizarFactura} descargarFactura={descargarFactura} actualizarEstadoPedido={actualizarEstadoPedido} toggleExpand={toggleExpand} procesarFacturaElectronica={procesarFacturaElectronica} reenviarCorreoFactura={reenviarCorreoFactura} pedidos={pedidos} errorPedidos={errorPedidos} loading={loading} qAplicada={qAplicada} expandidos={expandidos} facturasElectronicasEnCurso={facturasElectronicasEnCurso} correosFacturaEnCurso={correosFacturaEnCurso} facturaLoadingId={facturaLoadingId} estadosPedido={estadosPedido} estadosEnCurso={estadosEnCurso} />
      <PedidosPagination pagina={pagina} tamanoPagina={tamanoPagina} total={total}
        filas={pedidos.length} cargando={loading} onPaginaChange={cambiarPagina}
        onTamanoChange={cambiarTamanoPagina} />
      <VentaManualModal
        open={ventaManualOpen}
        onOpenChange={setVentaManualOpen}
        onCreated={() => cargar()}
      />
      <TercerosCrudModal open={tercerosOpen} onOpenChange={setTercerosOpen} />
      <PedidosAnularFacturaDialog pedido={anulacionPedido} motivo={motivoAnulacion} anulando={anulando} onMotivo={setMotivoAnulacion} onConfirmar={() => void confirmarAnulacion()} onCerrar={cerrarAnulacion} />
      <PedidosEstadosDialog guardarEstadoCatalogo={guardarEstadoCatalogo} estadosPedido={estadosPedido} estadosOpen={estadosOpen} setEstadosOpen={setEstadosOpen} estadosLoading={estadosLoading} estadoSaving={estadoSaving} estadoForm={estadoForm} setEstadoForm={setEstadoForm} />
      <PedidosVentasDialog realtimeConnected={realtimeConnected} cargarVentasReferencias={cargarVentasReferencias} reaplicarKardex={reaplicarKardex} reaplicandoId={reaplicandoId} ventasOpen={ventasOpen} setVentasOpen={setVentasOpen} setVentaDetalleId={setVentaDetalleId} ventasActualizadasEn={ventasActualizadasEn} ventas={ventas} ventasTotal={ventasTotal} ventasLoading={ventasLoading} ventasFiltros={ventasFiltros} setVentasFiltros={setVentasFiltros} />
      <VentaReferenciaDetalleModal
        venta={ventasOpen ? ventas.find((venta) => venta.id === ventaDetalleId) ?? null : null}
        onClose={() => setVentaDetalleId(null)}
      />
      <PedidosAuditoriaDialog cargarAuditorias={cargarAuditorias} auditoriaOpen={auditoriaOpen} setAuditoriaOpen={setAuditoriaOpen} auditorias={auditorias} auditoriaTotal={auditoriaTotal} auditoriaLoading={auditoriaLoading} auditoriaFiltros={auditoriaFiltros} setAuditoriaFiltros={setAuditoriaFiltros} />
      <PedidosFacturaPreviewDialog facturaPreview={facturaPreview} setFacturaPreview={setFacturaPreview} />
    </div>
  );

}
