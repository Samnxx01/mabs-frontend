import React from 'react';
import { type InventarioConfig, type InventarioLibroFiscalConfig } from '@/app/services/inventarioService';

/** Tipos, constantes y utilidades de ConfigFicales, separados del componente y de su hook. */
export type DraftLibroFiscal = InventarioLibroFiscalConfig;


export type ConfigFicalesProps = {
  config?: InventarioConfig | null;
  periodo?: string;
  saving?: boolean;
  setPeriodo?: React.Dispatch<React.SetStateAction<string>>;
  cerrarPeriodo?: () => Promise<void>;
};


export const FORMATOS: InventarioLibroFiscalConfig['formato'][] = ['PDF', 'EXCEL', 'XML', 'CSV'];


export const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `libro-fiscal-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;


export const blankDraft = (
  tipoLibro = '',
  periodicidad = '',
): DraftLibroFiscal => ({
  id: newId(),
  codigo: '',
  nombre: '',
  tipoLibro,
  periodicidad,
  formato: 'PDF',
  monedaId: '',
  moneda: '',
  prefijo: 'LF',
  padding: 6,
  siguiente: 1,
  anioFiscal: new Date().getFullYear(),
  descripcion: '',
  activo: true,
});


export const clampPadding = (value: unknown): number => Math.max(1, Math.min(12, Number(value) || 6));


export const previewConsecutivo = (row: Pick<InventarioLibroFiscalConfig, 'prefijo' | 'padding' | 'siguiente'>): string => {
  const prefijo = String(row.prefijo || 'LF').trim().toUpperCase();
  const padding = clampPadding(row.padding);
  const siguiente = Math.max(1, Number(row.siguiente) || 1);
  return `${prefijo}-${String(siguiente).padStart(padding, '0')}`;
};

/** Periodos YYYY-MM sugeridos para cerrar (ultimos 24 meses). */

export function periodosSugeridosParaCerrar(cantidadMeses = 24): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < cantidadMeses; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    out.push(`${y}-${m}`);
  }
  return out;
}
