import carritoService, { type PedidoAprobado } from '@/app/services/carritoService';

export const obtenerFacturaPdf = async (pedido: PedidoAprobado): Promise<{ blob: Blob; fileName: string }> => {
    if (!pedido.transactionId) throw new Error('El pedido no tiene ID de transacción para generar la factura.');
    await carritoService.emitirComprobantePedidoPdf({
      transactionId: pedido.transactionId,
      facturaId: pedido.invoiceNumber || undefined,
      ventaReferencia: pedido.ventaReferencia || undefined,
      referenciaPago: pedido.referenciaPago || undefined,
      carritoId: pedido.carritoId || undefined,
      snapshot: {
        estado: pedido.pagoEstado,
        facturaId: pedido.invoiceNumber,
        ventaReferencia: pedido.ventaReferencia,
        transactionId: pedido.transactionId,
        referenciaPago: pedido.referenciaPago,
        monto: pedido.total,
        total: pedido.total,
        moneda: pedido.moneda,
        email: pedido.facturacion.email,
        fecha: pedido.emitidaEn || pedido.fechaPedido,
        datosFacturacion: pedido.facturacion,
        items: pedido.items.map((item) => ({
          name: item.nombre,
          sku: item.skuOrigen || item.sku,
          quantity: item.cantidad,
          price: item.precioVentaCobrado,
        })),
      },
    });
    return carritoService.descargarComprobantePedidoPdf(pedido.transactionId);
  };
