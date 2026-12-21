/**
 * Contrato de API de la parametrización de membresías y monedas: URLs, helpers de ruta, tipos y normalizadores
 * de las respuestas del backend. Vive en la capa de servicios (y no en `presentation/`) para que los servicios
 * HTTP que lo usan no dependan de las pantallas; los componentes lo importan desde aquí.
 */
import { membershipBenefits } from '@/app/utils/membershipBenefits';
import {
  encodePublicIdForPath,
  normalizePublicIdForApi,
  resolveEntityPublicId,
  type EntityRef,
} from '@/app/utils/entityPublicId';

export const MEMBRESIA_PRECIO_LIST_URL = '/api/membresia/seguridad/crear/parametrizacion/membresia';
export const MEMBRESIA_PRECIO_CREATE_URL = '/api/membresia/seguridad/crear/parametrizacion/membresia/moneda';
export const MEMBRESIA_OPCIONES_PAGO_URL = '/api/membresia/seguridad/parametrizacion/membresia/opciones-pago';
export const MEMBRESIA_VIGENCIAS_URL = '/api/membresia/seguridad/parametrizacion/membresia/vigencias';
export const MONEDAS_LIST_URL = '/api/monedas/seguridad/listar/monedas';

export function membresiaPrecioUpdatePath(id: unknown): string {
  return `/api/membresia/seguridad/crear/parametrizacion/membresia/${encodePublicIdForPath(id)}`;
}

export function membresiaPrecioDesactivarPath(id: unknown): string {
  return `/api/membresia/seguridad/desactivar/parametrizacion/membresia/${encodePublicIdForPath(id)}`;
}

export function membresiaPrecioEliminarPath(id: unknown): string {
  return `/api/membresia/seguridad/eliminar/parametrizacion/membresia/${encodePublicIdForPath(id)}`;
}

export function monedaActualizarPath(id: unknown): string {
  return `/api/monedas/seguridad/actualizar/${encodePublicIdForPath(id)}`;
}

export function monedaEliminarPath(id: unknown): string {
  return `/api/monedas/seguridad/delete/${encodePublicIdForPath(id)}`;
}

export type MonedaApiRow = EntityRef & {
  monedas?: string;
  estadoMoneda?: boolean;
  activosInventory?: boolean;
  activoWompi?: boolean;
  usuarioId?: { nombre_cliente?: string; correo?: string } | null;
};

export type MonedaRow = {
  id: string;
  monedas: string;
  estadoMoneda: boolean;
  activosInventory?: boolean;
  activoWompi?: boolean;
  usuarioId?: MonedaApiRow['usuarioId'];
};

export type RenovacionApi = { habilitada: boolean; precioMembresia?: number | null; tipoPagos?: string | null; tipoPagoCodigo?: string | null; duracionVigenciaHoras?: number | null; reglaContableCodigo?: string | null; generaComisiones?: boolean; vigenciaEnlaceId?: string | null; vigenciaMembresiaId?: string | null };
export type MembresiaPrecioApiRow = EntityRef & {
  renovacion?: RenovacionApi;
  nombreMembresia?: string;
  descripcion?: string;
  beneficios?: string[];
  precioMembresia?: number;
  tipoPagos?: string;
  tipoPagoCodigo?: string | null;
  vigenciaMembresiaId?: string | null;
  duracionVigenciaHoras?: number | null;
  tipoProducto?: string;
  metodoPagoCodigo?: string | null;
  metodosPagoCodigos?: string[] | null;
  estadoPrecio?: boolean;
  esPrecioDefault?: boolean;
  creacionDate?: string;
  monedasId?: (EntityRef & { monedas?: string; estadoMoneda?: boolean }) | string | null;
  vigenciaAtribucionId?: (EntityRef & VigenciaAtribucionRow) | string | null;
  reglaContableId?: (EntityRef & { codigo?: string; nombre?: string; estado?: boolean }) | string | null;
  reglaContableCodigo?: string | null;
};

export type VigenciaAtribucionRow = EntityRef & {
  id?: string;
  codigo: string;
  nombre: string;
  tipo: 'CON_LIMITE' | 'SIN_LIMITE';
  valor: number | null;
  unidad: 'MINUTOS' | 'HORAS' | 'DIAS' | null;
  estado: boolean;
  /** false = vigencia de otro tenant: se puede usar pero no editar ni eliminar. */
  editable?: boolean;
};

export type MembresiaPrecioRow = {
  renovacion: RenovacionApi;
  id: string;
  nombreMembresia: string;
  descripcion: string;
  beneficios: string[];
  precioMembresia: number;
  tipoPagos: string;
  tipoPagoCodigo: string;
  /** Vigencia del catálogo elegida como tipo de pago; vacío si el plan conserva un tipo anterior. */
  vigenciaMembresiaId: string;
  duracionVigenciaHoras: number | null;
  tipoProducto: string;
  metodoPagoCodigo: string;
  metodosPagoCodigos: string[];
  estadoPrecio: boolean;
  esPrecioDefault: boolean;
  creacionDate: string;
  monedaId: string | null;
  monedaLabel: string;
  vigenciaAtribucionId: string;
  vigenciaAtribucionLabel: string;
  vigenciaAtribucionDetalle: string;
  reglaContableCodigo: string;
  reglaContableLabel: string;
};

export function normalizeMonedaFromApi(raw: MonedaApiRow): MonedaRow | null {
  const id = resolveEntityPublicId(raw);
  const monedas = String(raw?.monedas ?? '').trim();
  if (!id || !monedas) return null;
  return {
    id,
    monedas,
    estadoMoneda: raw.estadoMoneda === true,
    activosInventory: raw.activosInventory,
    activoWompi: raw.activoWompi,
    usuarioId: raw.usuarioId,
  };
}

export function normalizeMembresiaPrecioFromApi(raw: MembresiaPrecioApiRow): MembresiaPrecioRow | null {
  const id = resolveEntityPublicId(raw);
  if (!id) return null;

  const monedaRef = typeof raw.monedasId === 'object' && raw.monedasId ? raw.monedasId : null;
  const monedaId = monedaRef
    ? resolveEntityPublicId(monedaRef)
    : normalizePublicIdForApi(raw.monedasId);
  const vigenciaRef = typeof raw.vigenciaAtribucionId === 'object' && raw.vigenciaAtribucionId ? raw.vigenciaAtribucionId : null;
  const reglaRef = typeof raw.reglaContableId === 'object' && raw.reglaContableId ? raw.reglaContableId : null;

  return {
    id,
    renovacion: raw.renovacion || { habilitada: false },
    nombreMembresia: String(raw.nombreMembresia ?? '').trim(),
    descripcion: String(raw.descripcion ?? '').trim(),
    beneficios: membershipBenefits(raw.beneficios),
    precioMembresia: Number(raw.precioMembresia ?? 0),
    tipoPagos: String(raw.tipoPagos || raw.tipoPagoCodigo || '').trim(),
    tipoPagoCodigo: String(raw.tipoPagoCodigo || '').trim(),
    vigenciaMembresiaId: normalizePublicIdForApi(raw.vigenciaMembresiaId) || '',
    duracionVigenciaHoras: raw.duracionVigenciaHoras != null && Number.isFinite(Number(raw.duracionVigenciaHoras)) ? Number(raw.duracionVigenciaHoras) : null,
    tipoProducto: String(raw.tipoProducto ?? '').trim(),
    metodoPagoCodigo: String(raw.metodoPagoCodigo ?? '').trim(),
    metodosPagoCodigos: Array.isArray(raw.metodosPagoCodigos) && raw.metodosPagoCodigos.length > 0
      ? raw.metodosPagoCodigos.map((codigo) => String(codigo || '').trim()).filter(Boolean)
      : String(raw.metodoPagoCodigo ?? '').trim() ? [String(raw.metodoPagoCodigo).trim()] : [],
    estadoPrecio: raw.estadoPrecio !== false,
    esPrecioDefault: raw.esPrecioDefault === true,
    creacionDate: String(raw.creacionDate ?? ''),
    monedaId: monedaId || null,
    monedaLabel: monedaRef?.monedas ? String(monedaRef.monedas).trim() : '',
    vigenciaAtribucionId: vigenciaRef ? (resolveEntityPublicId(vigenciaRef) || '') : (normalizePublicIdForApi(raw.vigenciaAtribucionId) || ''),
    vigenciaAtribucionLabel: vigenciaRef ? String(vigenciaRef.nombre || vigenciaRef.codigo || '').trim() : '',
    vigenciaAtribucionDetalle: vigenciaRef
      ? [vigenciaRef.tipo === 'SIN_LIMITE' ? 'Sin limite' : vigenciaRef.valor != null ? String(vigenciaRef.valor) + ' ' + String(vigenciaRef.unidad || '').toLowerCase() : '', vigenciaRef.estado === false ? 'Inactiva' : ''].filter(Boolean).join(' - ')
      : '',
    reglaContableCodigo: String(raw.reglaContableCodigo || reglaRef?.codigo || '').trim(),
    reglaContableLabel: reglaRef ? String(reglaRef.nombre || reglaRef.codigo || '').trim() : '',
  };
}

/** ID público (iud) u ObjectId para body/path de APIs de membresía y monedas. */
export function resolveMonedaIdForApiBody(monedasId: string): string | undefined {
  const id = normalizePublicIdForApi(monedasId);
  return id || undefined;
}

export function findEntityByPublicId<T extends { id: string }>(rows: T[], id: string): T | undefined {
  const needle = normalizePublicIdForApi(id);
  if (!needle) return undefined;
  return rows.find((row) => row.id === needle);
}
