import { type CrearComprobanteContablePayload } from '@/app/services/inventarioService';

/** Tipos, constantes y utilidades de ConfigComprobante, separados del componente y de su hook. */
export const money = (value: number): string =>
  Number(value || 0).toLocaleString('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });


export const qty = (value: number): string =>
  Number(value || 0).toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });


export const shortHash = (value?: string | null): string => {
  const raw = String(value || '').trim();
  if (!raw) return '-';
  return raw.length > 16 ? `${raw.slice(0, 10)}...${raw.slice(-6)}` : raw;
};


export const textoUsuarioComprobante = (
  usuario?: { nombre?: string; correo?: string | null } | null,
): string => {
  const nombre = String(usuario?.nombre || '').trim();
  const correo = String(usuario?.correo || '').trim();
  return nombre || correo || '—';
};


export const formatDate = (value?: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('es-CO');
};

/** Etiquetas del campo movementType en inventoryledgers (kardex contable). */

export const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  PURCHASE: 'Compra',
  SALE: 'Venta',
  ADJUSTMENT_IN: 'Ajuste entrada',
  ADJUSTMENT_OUT: 'Ajuste salida',
  REVERSAL: 'Reversión',
};


export const labelTipoMovimientoLedger = (tipo: string): string =>
  MOVEMENT_TYPE_LABELS[String(tipo || '').trim().toUpperCase()] || String(tipo || '').replace(/_/g, ' ');


export const emptyForm = (codigo = 'COMPROBANTE_CONTABLE'): CrearComprobanteContablePayload => ({
  sku: '',
  bodega: '',
  direction: 'IN',
  quantity: 1,
  unitCost: 0,
  reason: '',
  documentoCodigo: codigo,
  usarSecuenciaAutomatica: true,
  referenceDocument: {
    type: codigo,
    number: '',
    issuedAt: new Date().toISOString().slice(0, 10),
  },
});
