import { type PosMedioPago } from '@/app/services/posService';

/** Tipos, constantes y utilidades de PosMostrador, separados del componente y de su hook. */
export const MEDIOS: PosMedioPago[] = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'OTRO'];

export const SELECT_CLS = 'h-9 rounded-md border border-input bg-background px-2 text-sm';


export const cop = (n: number | null | undefined): string =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(n ?? 0));


export const errMsg = (e: unknown, fallback: string): string => (e instanceof Error && e.message ? e.message : fallback);


export interface Linea {
  sku: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  stockDisponible: number;
}
