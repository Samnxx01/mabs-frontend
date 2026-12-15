export type ImpuestoLinea = {
  productoId: string; baseImponible: number; aplicaImpuesto: boolean;
  detalleImpuestos: Array<{ codigo?: string; nombre?: string; tarifa?: number; valor: number }>;
  totalImpuestos: number; totalConImpuestos: number;
};
export type ReferidorBypass = { id: string; nombre: string; correo: string; rol?: string; politica: { codigo: string; decision: string } };
export type VentaManualPreview = { items: ImpuestoLinea[]; subtotal: number; totalImpuestos: number; total: number };
