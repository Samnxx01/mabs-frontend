/**
 * Fachada del carrito de compras. Solo compone el servicio público a partir de sus partes y reexporta los tipos,
 * para que los consumidores sigan importando desde aquí:
 * - carrito/carritoTipos: contratos del carrito, pago, pedidos y auditorías.
 * - carrito/carritoClienteApi: carrito, checkout y pago del comprador (identidad de sesión del carrito).
 * - carrito/pedidosAdminApi: gestión administrativa de pedidos, ventas y auditorías.
 * Los miembros se declaran uno a uno (sin `...`) porque el manifiesto de endpoints por vista los sigue por nombre.
 */

import { carritoClienteApi } from './carrito/carritoClienteApi';
import { pedidosAdminApi } from './carrito/pedidosAdminApi';

export type * from './carrito/carritoTipos';
export { getCarritoPublicId } from './carrito/carritoClienteApi';

/**
 * Código con que el backend avisa que el carrito se ajustó solo porque cambiaron las reglas de venta
 * (cantidad máxima o descuento). El checkout se corta, pero el carrito ya quedó corregido.
 * EN: Error code returned when the cart was auto-adjusted after sales-rule changes.
 */
export const CARRITO_AJUSTADO_POR_REGLAS = 'CARRITO_AJUSTADO_POR_REGLAS';

/** Evento de ventana: el CartProvider lo escucha para recargar el carrito ya ajustado. */
export const CARRITO_AJUSTADO_EVENT = 'carrito-ajustado-por-reglas';

/**
 * API pública del carrito: mismas funciones de siempre, delegadas a la parte que las implementa.
 */
const carritoService = {
  listarMetodosPagoProducto: carritoClienteApi.listarMetodosPagoProducto,
  obtenerOCrear: carritoClienteApi.obtenerOCrear,
  obtenerPorIdSeguro: carritoClienteApi.obtenerPorIdSeguro,
  obtenerPorId: carritoClienteApi.obtenerPorId,
  agregarItem: carritoClienteApi.agregarItem,
  actualizarCantidad: carritoClienteApi.actualizarCantidad,
  eliminarItem: carritoClienteApi.eliminarItem,
  vaciar: carritoClienteApi.vaciar,
  aplicarDescuento: carritoClienteApi.aplicarDescuento,
  removerDescuento: carritoClienteApi.removerDescuento,
  sincronizar: carritoClienteApi.sincronizar,
  reabrirTrasPagoFallido: carritoClienteApi.reabrirTrasPagoFallido,
  abandonarCheckoutPagoDeclinado: carritoClienteApi.abandonarCheckoutPagoDeclinado,
  guardarDatosFacturacion: carritoClienteApi.guardarDatosFacturacion,
  checkout: carritoClienteApi.checkout,
  ejecutarPagoWompi: carritoClienteApi.ejecutarPagoWompi,
  emitirComprobantePedidoPdf: carritoClienteApi.emitirComprobantePedidoPdf,
  descargarComprobantePedidoPdf: carritoClienteApi.descargarComprobantePedidoPdf,
  consultarEstadoPagoWompi: carritoClienteApi.consultarEstadoPagoWompi,
  listarMisPedidos: carritoClienteApi.listarMisPedidos,
  cancelar: carritoClienteApi.cancelar,
  cancelarPedido: carritoClienteApi.cancelarPedido,
  cancelarCompra: carritoClienteApi.cancelarCompra,
  reaplicarKardexPedido: pedidosAdminApi.reaplicarKardexPedido,
  listarPedidosAprobados: pedidosAdminApi.listarPedidosAprobados,
  listarEstadosPedido: pedidosAdminApi.listarEstadosPedido,
  guardarEstadoPedido: pedidosAdminApi.guardarEstadoPedido,
  actualizarEstadoPedido: pedidosAdminApi.actualizarEstadoPedido,
  generarFacturaElectronicaPedido: pedidosAdminApi.generarFacturaElectronicaPedido,
  reenviarCorreoFacturaPedido: pedidosAdminApi.reenviarCorreoFacturaPedido,
  anularFacturaPedido: pedidosAdminApi.anularFacturaPedido,
  listarProcesosEnCurso: pedidosAdminApi.listarProcesosEnCurso,
  listarAuditoriasProducto: pedidosAdminApi.listarAuditoriasProducto,
  listarVentasReferencias: pedidosAdminApi.listarVentasReferencias,
  previsualizarVentaManual: pedidosAdminApi.previsualizarVentaManual,
  listarReferidoresBypassPipelineB: pedidosAdminApi.listarReferidoresBypassPipelineB,
  crearVentaManual: pedidosAdminApi.crearVentaManual,
};

export default carritoService;
