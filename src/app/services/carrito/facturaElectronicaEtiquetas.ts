/**
 * Etiquetas legibles de la factura electrónica en la lista de pedidos: el estado de transmisión a la DIAN en español y
 * el medio de pago reducido a su nombre corto (el catálogo de pagos puede traer la razón social completa del proveedor).
 */

const ESTADOS_DIAN: Record<string, string> = {
  NOT_REQUESTED: 'Sin transmitir',
  PENDING: 'Pendiente de envío',
  SENT: 'Enviada a la DIAN',
  ACCEPTED: 'Aceptada por la DIAN',
  REJECTED: 'Rechazada por la DIAN',
  FAILED: 'Falló el envío',
};

/** Estado de transmisión en español; un estado desconocido se muestra tal cual. */
export const etiquetaEstadoDian = (estado?: string | null): string => {
  const clave = String(estado || '').trim().toUpperCase();
  if (!clave) return ESTADOS_DIAN.NOT_REQUESTED;
  return ESTADOS_DIAN[clave] ?? clave;
};

/** Pone en mayúscula inicial cada palabra («NEQUI» → «Nequi»). */
const capitalizar = (texto: string): string =>
  texto.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, espacio: string, letra: string) => `${espacio}${letra.toUpperCase()}`);

/**
 * Nombre corto del medio de pago. Un texto largo (razón social con aclaraciones) se corta antes de la forma societaria
 * («S.A.», «S.A.S.», «LTDA»), de un paréntesis o de una coma, y se escribe en mayúscula inicial.
 * Ej.: «NEQUI S.A. COMPAÑÍA DE FINANCIAMIENTO (EN ADELANTE LA SOCIEDAD)…» → «Nequi».
 */
export const etiquetaMedioPago = (texto?: string | null): string => {
  const limpio = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpio) return 'No identificado';
  if (limpio.length <= 24) return /^[A-Z0-9_ ]+$/.test(limpio) ? capitalizar(limpio.replace(/_/g, ' ')) : limpio;
  const corte = limpio.search(/\s+(S\.?\s?A\.?S?\.?|LTDA\.?|S\.?\s?C\.?A\.?)(\s|,|$)|\(|,/i);
  const corto = (corte > 0 ? limpio.slice(0, corte) : limpio.slice(0, 24)).trim();
  return capitalizar(corto);
};
