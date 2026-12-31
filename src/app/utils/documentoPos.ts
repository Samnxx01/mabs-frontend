/**
 * Reglas puras de la pantalla «POS electrónico»: carrito, validación previa, cuerpo exacto de la solicitud y etiquetas.
 * Sin imports (ni React, ni HTTP): los importes definitivos (impuestos, total, cambio) los calcula el servidor.
 * EN: Pure rules of the POS electronic screen.
 */

interface Linea { sku: string; nombre: string; cantidad: number; precioUnitario: number; stockDisponible: number }
interface Pago { medio: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'OTRO'; valor: number; referencia?: string }
interface Producto { sku: string; nombre: string; precio: number; stockDisponible: number }

export const MEDIOS_PAGO_POS = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'OTRO'] as const;
export const ETIQUETA_MEDIO_POS: Record<string, string> = {
  EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia', OTRO: 'Otro',
};
const ETIQUETAS_ESTADO: Record<string, string> = {
  PENDIENTE: 'Pendiente de envío', ENVIADO: 'Enviado (en validación)', ACEPTADO: 'Aceptado por la DIAN',
  RECHAZADO: 'Rechazado por la DIAN', FALLIDO: 'Falló el envío',
};

export const etiquetaEstadoPos = (estado: string): string => ETIQUETAS_ESTADO[estado] ?? estado;

/** Un tiquete en envío MANUAL pendiente o fallido se puede enviar a la DIAN con el botón. */
export const puedeEnviarPos = (d: { modoEnvio: string; estado: string }): boolean =>
  d.modoEnvio === 'MANUAL' && (d.estado === 'PENDIENTE' || d.estado === 'FALLIDO');

/** Suma una unidad si el SKU ya está; si no, lo agrega con el precio del catálogo. */
export function agregarAlCarritoPos(lineas: Linea[], p: Producto): Linea[] {
  const i = lineas.findIndex((l) => l.sku === p.sku);
  if (i >= 0) return lineas.map((l, j) => (j === i ? { ...l, cantidad: l.cantidad + 1 } : l));
  return [...lineas, { sku: p.sku, nombre: p.nombre, cantidad: 1, precioUnitario: p.precio, stockDisponible: p.stockDisponible }];
}

/** Subtotal del carrito sin impuestos (referencia; el total lo da la vista previa del servidor). */
export const subtotalCarritoPos = (lineas: Linea[]): number =>
  Math.round(lineas.reduce((s, l) => s + l.cantidad * l.precioUnitario, 0) * 100) / 100;

/** Total recibido de los medios de pago con valor. */
export const recibidoPagosPos = (pagos: Pago[]): number =>
  Math.round(pagos.reduce((s, p) => s + (Number(p.valor) > 0 ? Number(p.valor) : 0), 0) * 100) / 100;

/** Errores antes de pedir la vista previa (los del anexo y del stock los responde el servidor). */
export function erroresCarritoPos(lineas: Linea[], pagos: Pago[]): string[] {
  const errores: string[] = [];
  if (!lineas.length) errores.push('Agregue al menos un producto.');
  lineas.forEach((l) => {
    if (!(l.cantidad > 0)) errores.push(`${l.nombre}: la cantidad debe ser mayor que cero.`);
    if (!(l.precioUnitario >= 0)) errores.push(`${l.nombre}: el precio no puede ser negativo.`);
  });
  if (!pagos.some((p) => Number(p.valor) > 0)) errores.push('Registre al menos un medio de pago con valor.');
  return errores;
}

/** Cuerpo exacto para el backend: solo campos permitidos y pagos con valor. */
export function solicitudDocumentoPos(
  { turnoId, lineas, pagos, clave, terceroId }: { turnoId: string; lineas: Linea[]; pagos: Pago[]; clave: string; terceroId?: string | null },
): { claveIdempotencia: string; turnoId: string; items: Array<{ sku: string; cantidad: number; precioUnitario: number }>; pagos: Pago[]; terceroId?: string } {
  const solicitud: { claveIdempotencia: string; turnoId: string; items: Array<{ sku: string; cantidad: number; precioUnitario: number }>; pagos: Pago[]; terceroId?: string } = {
    claveIdempotencia: clave,
    turnoId,
    items: lineas.map((l) => ({ sku: l.sku, cantidad: Number(l.cantidad), precioUnitario: Number(l.precioUnitario) })),
    pagos: pagos.filter((p) => Number(p.valor) > 0).map((p) => {
      const referencia = (p.referencia ?? '').trim();
      return referencia ? { medio: p.medio, valor: Number(p.valor), referencia } : { medio: p.medio, valor: Number(p.valor) };
    }),
  };
  if (terceroId) solicitud.terceroId = terceroId;
  return solicitud;
}

/** El backend exige un UUID: si la clave llega como 32 hexadecimales (navegador sin randomUUID), se le da ese formato. */
export function claveUuidPos(clave: string): string {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clave)) return clave.toLowerCase();
  const hex = clave.toLowerCase().replace(/[^0-9a-f]/g, '').padEnd(32, '0').slice(0, 32);
  const variante = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variante}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** Suma `faltante` al primer pago en efectivo (o agrega uno): cubre el total que dio la vista previa del servidor. */
export function completarEfectivoPos(pagos: Pago[], faltante: number): Pago[] {
  if (!(faltante > 0)) return pagos;
  const i = pagos.findIndex((p) => p.medio === 'EFECTIVO');
  if (i < 0) return [...pagos, { medio: 'EFECTIVO', valor: faltante }];
  return pagos.map((p, j) => (j === i ? { ...p, valor: Math.round(((Number(p.valor) || 0) + faltante) * 100) / 100 } : p));
}
