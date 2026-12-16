import {
  extraerEstadoWompiDeRespuestaCarrito,
  extraerMontoCopDeRespuestaCarrito,
  extraerReferenciaWompiDeRespuestaCarrito,
} from './wompiPaymentStatus';

/** Adapta la respuesta autoritativa; el hook monitorea los pagos pendientes en segundo plano. */
export function mapRespuestaPagoWompi(data: Record<string, unknown> & { transaccion?: { id?: string } }) {
  return {
    wompiStatus: extraerEstadoWompiDeRespuestaCarrito(data),
    referenciaPago: String(data.reference || ''),
    ventaReferencia: String(data.ventaReferencia || ''),
    facturaId: String(data.facturaId || ''),
    transactionId: String(data.transactionId || data.transaccion?.id || ''),
    monto: extraerMontoCopDeRespuestaCarrito(data),
    referencia: extraerReferenciaWompiDeRespuestaCarrito(data),
  };
}
