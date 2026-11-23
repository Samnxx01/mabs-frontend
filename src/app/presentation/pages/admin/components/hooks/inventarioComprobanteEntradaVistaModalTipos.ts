

/** Tipos, constantes y utilidades de InventarioComprobanteEntradaVistaModal, separados del componente y de su hook. */
export const moneyCo = (n: number): string =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);


export const formatQty = (value: number): string =>
  new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value);


export const formatDateTimeCo = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};


export type InventarioComprobanteEntradaVistaModalProps = {
  open: boolean;
  recepcionId: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirmarComprobante?: (recepcionId: string) => Promise<void>;
  /** Ids de comprobantes confirmándose en segundo plano (no solo el de este modal): permite
   * cerrar esta ventana y abrir/confirmar otro comprobante mientras el anterior sigue en
   * curso, en vez de bloquear hasta que termine — igual que en órdenes de compra. */
  confirmandoIds?: Set<string>;
  /** Se dispara tras anular o regenerar: la orden de compra, el stock y el listado de
   * comprobantes usados por el formulario de "Registrar movimiento" quedan desactualizados. */
  onCambio?: (recepcionId: string) => Promise<void>;
};
