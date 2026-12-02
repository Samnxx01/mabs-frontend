/**
 * @module
 * Cuentas de la caja del POS, movidas tal cual desde PosMostrador y usePosMostrador. Funciones puras.
 * Los impuestos los calcula el backend al facturar.
 */

/** Total de la venta en curso: cantidad por precio de cada línea. */
export const totalVentaPos = (lineas: Array<{ cantidad: number; precioUnitario: number }>): number =>
    lineas.reduce((a, l) => a + l.cantidad * l.precioUnitario, 0);

/** Dinero recibido entre todos los medios de pago. */
export const recibidoPos = (pagos: Array<{ valor?: unknown }>): number =>
    pagos.reduce<number>((a, p) => a + (Number(p.valor) || 0), 0);

/** Efectivo que debería haber en caja: base de apertura más ventas en efectivo. */
export const efectivoEsperadoPos = (
    turno: { apertura: { baseEfectivo?: number | null }; totales: { efectivo?: number | null } } | null | undefined,
): number => (turno?.apertura.baseEfectivo ?? 0) + (turno?.totales.efectivo ?? 0);

/** Cambio a devolver; nunca negativo. */
export const cambioPos = (recibido: number, total: number): number => Math.max(0, recibido - total);

/** Cantidad digitada en una línea: mínimo 1. */
export const cantidadDigitadaPos = (valor: unknown): number => Math.max(1, Number(valor) || 1);

/** Precio digitado en una línea: nunca negativo. */
export const precioDigitadoPos = (valor: unknown): number => Math.max(0, Number(valor) || 0);
