/** Etiquetas, opciones de periodo y textos de ayuda del visualizador de asientos. */

export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const PERIODOS_INICIALES = [
  { codigo: 'MES_ACTUAL', etiqueta: 'Mes actual' },
  { codigo: 'MES_ANTERIOR', etiqueta: 'Mes anterior' },
  { codigo: 'ANIO_ACTUAL', etiqueta: 'Todo el año actual' },
  { codigo: 'FIJO', etiqueta: 'Un periodo fijo' },
] as const;

const ETIQUETAS: Record<string, string> = {
  INVENTARIO: 'Inventario', CONTRAPARTIDA: 'Contrapartida', COSTO_VENTA: 'Costo de venta',
  RECAUDO: 'Recaudo', INGRESO: 'Ingreso', IMPUESTO: 'Impuesto', REDONDEO: 'Redondeo',
  PURCHASE: 'Compra', SALE: 'Venta', ADJUSTMENT_IN: 'Ajuste entrada', ADJUSTMENT_OUT: 'Ajuste salida',
  REVERSAL: 'Reversión', VALUE_ADJUSTMENT: 'Ajuste de valor', VENTA_INGRESO: 'Ingreso por venta', REVERSA: 'Reversa',
  CARRITO: 'Compra de producto', VENTA_MANUAL: 'Factura manual', MEMBRESIA: 'Membresía',
  pending: 'Pendiente', failed: 'Con error', blocked: 'Bloqueado',
};

export const etiqueta = (codigo?: string | null): string => {
  const valor = String(codigo || '').trim();
  return ETIQUETAS[valor] || valor.replace(/_/g, ' ') || '—';
};

export const AYUDA_ASIENTOS = {
  title: 'Asientos contables',
  description: 'Un asiento por cada movimiento, filtrado por año y mes.',
  details: [
    'Inventario: cada movimiento del kardex es un asiento e incluye todas sus secuencias (documento, recepción, orden).',
    'Ventas y membresías: ingreso por compra de producto, factura manual y membresía.',
    'Con «Parametrizar» defines la zona horaria, los años, el periodo inicial, la opción «Todo el año» y los totales.',
    'Los pendientes aparecen con su motivo cuando una venta aún no se ha contabilizado.',
    'Las cuentas contables aún no están parametrizadas: la partida se muestra por concepto.',
  ],
};
