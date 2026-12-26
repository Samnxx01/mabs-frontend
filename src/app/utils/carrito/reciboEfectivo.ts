/**
 * Recibo de la venta manual en efectivo: traduce `data` de `POST /api/carrito/admin/venta-manual` (201) al modelo que pinta
 * el modal del cambio. Puro: sin React ni HTTP. Los importes los calcula y guarda el servidor (`ventapagosefectivo`); aquí
 * solo se leen, con respaldo en los campos planos `efectivoRecibido`/`devolucion` de respuestas anteriores.
 * EN: Maps the cash manual-sale response to the change (vuelto) receipt view model.
 */

/** Recibo listo para el modal. */
export interface ReciboEfectivoVista {
  facturaId: string;
  total: number;
  efectivoRecibido: number;
  devolucion: number;
  token: string;
  aviso: string;
}

const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);
const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/**
 * @param data `resp.data` de la venta manual pagada. @param recibidoLocal Efectivo digitado (respaldo).
 * @returns Recibo o null si la respuesta no es de una venta pagada.
 */
export function mapearReciboEfectivo(data: Record<string, unknown> | null | undefined, recibidoLocal = 0): ReciboEfectivoVista | null {
  if (!data || data.pagoYaRecibido !== true) return null;
  const pago = (data.pagoEfectivo && typeof data.pagoEfectivo === 'object' ? data.pagoEfectivo : {}) as Record<string, unknown>;
  const desglose = (data.desglose && typeof data.desglose === 'object' ? data.desglose : {}) as Record<string, unknown>;
  const total = num(pago.total ?? desglose.total);
  const efectivoRecibido = num(pago.efectivoRecibido ?? data.efectivoRecibido ?? recibidoLocal);
  return {
    facturaId: texto(pago.facturaId) || texto(data.facturaId),
    total,
    efectivoRecibido,
    devolucion: num(pago.devolucion ?? data.devolucion ?? Math.max(0, efectivoRecibido - total)),
    token: texto(pago.token),
    aviso: texto(pago.aviso),
  };
}
