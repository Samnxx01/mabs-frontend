/**
 * Contratos de los catálogos (tipos de movimiento, unidades, tipos y causales de ajuste) y de los ajustes. Solo tipos.
 */

import type { UbicacionInventario } from './inventarioStockTipos';

export type InventarioApiResult<T> = {
  data: T;
  msg?: string;
};

export type TipoAjuste = 'POSITIVO' | 'NEGATIVO';

export type EstadoAjuste = 'SOLICITADO' | 'APROBADO' | 'RECHAZADO';

export interface InventarioTipoMovimiento {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  naturaleza: 'ENTRADA' | 'SALIDA';
  estado: boolean;
}

export type TipoUnidadMedida = string;

export interface InventarioTipoUnidadMedida {
  _id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
}

export interface InventarioUnidadMedida {
  _id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  tipoUnidad?: TipoUnidadMedida;
  esUnidadBaseInventario?: boolean;
  unidadBaseRelacionada?: { _id: string; codigo: string; nombre: string } | null;
  factorConversionHaciaBase?: number | null;
}

export interface InventarioTipoAjuste {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  direccion: TipoAjuste;
  descripcion?: string;
  estado: boolean;
}

export interface InventarioCausalAjuste {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  tipoMovimientoId?: InventarioTipoMovimiento | string | null;
  tipoMovimiento?: InventarioTipoMovimiento | null;
  tipoMovimientoReferenciaId?: string | null;
  tipoMovimientoRelacionValida?: boolean;
  estado: boolean;
}

export interface AjusteInventario {
  _id?: string;
  iud?: string;
  sku: string;
  bodega: string;
  bodegaDestino?: string | null;
  tipoAjusteCodigo?: string;
  tipoAjuste: TipoAjuste;
  recepcionCompraId?: string | null;
  causal: string;
  cantidad: number;
  costoUnitarioReferencia?: number;
  observacion?: string;
  estado: EstadoAjuste;
  movimientoId?: string | null;
  movimientoEntradaId?: string | null;
  createdAt?: string;
}

export interface AjustePayload {
  recepcionCompraId?: string;
  sku: string;
  bodega: string;
  bodegaDestino?: string;
  tipoAjusteCodigo: string;
  causal: string;
  cantidad: number;
  costoUnitarioReferencia?: number;
  observacion?: string;
  ubicacion?: UbicacionInventario;
}
