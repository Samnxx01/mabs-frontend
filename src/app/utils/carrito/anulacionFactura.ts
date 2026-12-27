/**
 * Reglas de presentación de la anulación de facturas de venta (puras, sin React ni HTTP). La regla real vive en el backend
 * (`POST /api/carrito/admin/facturas/{id}/anular`): solo se anula una factura CONFIRMADO no transmitida a la DIAN; si ya fue
 * enviada, aceptada o está en envío, la corrección es una nota crédito electrónica.
 * EN: Presentation rules for cancelling a sales invoice.
 */

/** Estados de transmisión con los que la factura ya existe (o está por existir) ante la DIAN. */
export const TRANSMISION_REQUIERE_NOTA_CREDITO: readonly string[] = ['PENDING', 'SENT', 'ACCEPTED'];

/** Datos mínimos del pedido para decidir la acción. */
export interface PedidoAnulable {
  invoiceId?: string | null;
  invoiceEstado?: string | null;
  facturaElectronica?: { estadoTransmision?: string | null } | null;
}

/** Estado de la acción «Anular factura» para un pedido. */
export interface EstadoAnulacion {
  visible: boolean;
  requiereNotaCredito: boolean;
  aviso: string;
}

/**
 * Visible solo con factura CONFIRMADO; si ya fue transmitida, indica que debe crearse una nota crédito.
 */
export function estadoAnulacion(pedido: PedidoAnulable): EstadoAnulacion {
  const confirmada = String(pedido.invoiceEstado || '').toUpperCase() === 'CONFIRMADO';
  const transmision = String(pedido.facturaElectronica?.estadoTransmision || '').toUpperCase();
  const requiereNotaCredito = TRANSMISION_REQUIERE_NOTA_CREDITO.includes(transmision);
  return {
    visible: confirmada && Boolean(pedido.invoiceId),
    requiereNotaCredito,
    aviso: requiereNotaCredito
      ? `La factura ya fue transmitida a la DIAN (${transmision}). No se puede anular: debe crear una nota crédito electrónica desde Notas débito y crédito.`
      : 'La factura se anula en el sistema: las salidas de kardex vuelven a entrar con una contrapartida (no se borran) y la factura electrónica, si existe, no se transmitirá.',
  };
}

/** Motivo válido: 5 a 300 caracteres. @returns mensaje de error o null. */
export function validarMotivoAnulacion(motivo: string): string | null {
  const t = String(motivo || '').trim();
  if (t.length < 5) return 'Escriba el motivo de la anulación (mínimo 5 caracteres).';
  if (t.length > 300) return 'El motivo no puede superar 300 caracteres.';
  return null;
}

/** Datos mínimos de una factura anulada para la etiqueta. */
export interface PedidoConAnulacion {
  invoiceEstado?: string | null;
  anulacion?: { motivo?: string | null; anuladoPorNombre?: string | null } | null;
}

/**
 * Etiqueta «Anulada por …» de la lista de pedidos aprobados; null si la factura no está anulada.
 * El título lleva el motivo para mostrarlo al pasar el cursor.
 */
export function etiquetaAnulada(pedido: PedidoConAnulacion): { texto: string; titulo: string } | null {
  if (String(pedido.invoiceEstado || '').toUpperCase() !== 'CANCELADO' || !pedido.anulacion) return null;
  const nombre = String(pedido.anulacion.anuladoPorNombre || '').trim() || 'usuario sin nombre registrado';
  const motivo = String(pedido.anulacion.motivo || '').trim();
  return { texto: `Anulada por ${nombre}`, titulo: motivo ? `Motivo: ${motivo}` : 'Factura anulada' };
}
