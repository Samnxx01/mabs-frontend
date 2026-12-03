/**
 * Datos de conciliacion de una auditoria de pago (cobro informado por Wompi distinto al registrado, estado ERROR).
 * Consume la forma que devuelven GET /api/carrito/admin/auditorias-productos y
 * GET /api/membresia/seguridad/auditoria/pagos. No hace peticiones ni usa cache.
 * Usado por: hooks/membresia/useAuditoriaPagosMembresia y pages/admin/hooks/usePedidosAprobadosCarrito.
 */
export interface ConciliacionCobro {
  motivo?: 'MONTO_DISTINTO' | 'MONEDA_DISTINTA' | 'MONTO_Y_MONEDA_DISTINTOS' | string;
  /** Montos en centavos. */
  montoEsperado?: number | null;
  monedaEsperada?: string | null;
  montoRecibido?: number | null;
  monedaRecibida?: string | null;
  transactionId?: string | null;
  detectadoEn?: string | null;
}

/** Opciones del filtro de estado de la auditoria de pagos de productos. */
export const ESTADOS_AUDITORIA_PRODUCTO: ReadonlyArray<{ valor: string; etiqueta: string }> = [
  ...['CREATED', 'PENDING', 'APPROVED', 'DECLINED', 'VOIDED'].map((valor) => ({ valor, etiqueta: valor })),
  { valor: 'ERROR', etiqueta: 'ERROR (cobro distinto)' },
];

const MOTIVOS: Record<string, string> = {
  MONTO_DISTINTO: 'Monto distinto',
  MONEDA_DISTINTA: 'Moneda distinta',
  MONTO_Y_MONEDA_DISTINTOS: 'Monto y moneda distintos',
};

const dinero = (centavos?: number | null, moneda?: string | null): string => (typeof centavos === 'number'
  ? `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(centavos / 100)} ${moneda || ''}`.trim()
  : 'sin dato');

/** Texto con el motivo y los montos esperado y recibido; cadena vacia si no hay conciliacion. */
export const describirConciliacion = (conciliacion?: ConciliacionCobro | null): string => (conciliacion?.motivo
  ? `${MOTIVOS[conciliacion.motivo] || conciliacion.motivo}: esperado ${dinero(conciliacion.montoEsperado, conciliacion.monedaEsperada)}, recibido ${dinero(conciliacion.montoRecibido, conciliacion.monedaRecibida)}`
  : '');

/** Agrega `detalleConciliacion` a cada fila de auditoria. */
export const conDetalleConciliacion = <T extends { conciliacion?: ConciliacionCobro | null }>(
  filas: T[],
): Array<T & { detalleConciliacion: string }> => filas.map((fila) => ({
  ...fila,
  detalleConciliacion: describirConciliacion(fila.conciliacion),
}));
