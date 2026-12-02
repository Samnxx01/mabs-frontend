/**
 * @module
 * Disponible para venta de un SKU, movido tal cual desde InventarioSkuModal. Función pura.
 */

/** Kardex menos la reserva (stock mínimo); nunca negativo. */
export const calcularDisponibleVenta = (stockKardex: number, stockMinimo: number): number => {
  const total = Math.max(0, Number(stockKardex) || 0);
  const reserva = Math.max(0, Number(stockMinimo) || 0);
  return Math.max(0, total - reserva);
};
