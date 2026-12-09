import { type TenantDbConfig, type TenantDisponible, type ContenedorParametrizacion } from '../../../../services/tenantDbService';

/** Tipos, constantes y utilidades de TenantDbManager, separados del componente y de su hook. */
export const READY_STATE_LABEL: Record<number, string> = {
  0: 'Desconectada',
  1: 'Conectada',
  2: 'Conectando',
  3: 'Desconectando',
};


export const READY_STATE_COLOR: Record<number, string> = {
  0: 'text-destructive',
  1: 'text-success',
  2: 'text-warning',
  3: 'text-warning',
};


export const NOMBRE_CONTENEDOR_MANUAL = '__manual__';

export const CONTENEDOR_RAIZ = '__root__';

export const buildCorporativoMapKey = (corporativoId?: string | null) =>
  corporativoId ? `corp:${corporativoId}` : '';


export const getContenedorLabel = (contenedor: ContenedorParametrizacion) =>
  contenedor.displayLabel || contenedor.pathLabels?.join(' > ') || contenedor.nombre;


export const getContenedorTreeLabel = (contenedor: ContenedorParametrizacion) => {
  const nivel = Math.max(1, Number(contenedor.nivel || 1));
  const prefijo = nivel > 1 ? `${'  '.repeat(nivel - 1)}↳ ` : '';
  const secuencia = contenedor.secuenciaJerarquica || String(contenedor.secuencia || '');
  return `${prefijo}${getContenedorLabel(contenedor)}${secuencia ? ` (seq: ${secuencia})` : ''}`;
};


export const resolveContenedorId = (
  contenedor: TenantDbConfig['contenedorId'] | ContenedorParametrizacion | string | null | undefined
) => {
  if (!contenedor) return '';
  if (typeof contenedor === 'string') return contenedor;
  if (typeof contenedor === 'object') {
    if ('iud' in contenedor && contenedor.iud) return String(contenedor.iud);
    if ('_id' in contenedor && contenedor._id) return String(contenedor._id);
  }
  return '';
};


export const getConfigJerarquiaLabel = (config: TenantDbConfig) => {
  return config.secuenciaHijoLabel || config.secuenciaHijo?.join('.') || 'sin-secuencia';
};


export const resolveConfigRefId = (
  value: TenantDbConfig['parentTenantDbConfig'] | TenantDbConfig['rootTenantDbConfig'] | string | null | undefined
) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return String(value.iud || value._id || '');
};


export const getPreviewEntries = (doc: Record<string, unknown>) =>
  Object.entries(doc || {})
    .filter(([key]) => !['__v'].includes(key))
    .slice(0, 6);


export function resolveTenantDisponibleByCorporativoId(
  tenantsDisponibles: TenantDisponible[],
  corporativoId: string
) {
  return tenantsDisponibles.find((tenant) => tenant.corporativo?.iud === corporativoId) ?? null;
}

// ─── Formulario de conexión ───────────────────────────────────────────────────


export interface FormConexion {
  configId?: string;
  corporativoId: string;
  contenedorId: string;
  parentTenantDbConfigId?: string;
  poolName: string;
  mongoUri: string;
  dbName: string;
  urlBase: string;
  backupReplicaDbName?: string;
  /** Pide migrar esquemas (colecciones e índices) a la BD del tenant al guardar. Apagado por defecto: guardar no migra. */
  migrar?: boolean;
}


export const FORM_VACIO: FormConexion = {
  configId: '',
  corporativoId: '',
  contenedorId: '',
  parentTenantDbConfigId: '',
  poolName: '',
  mongoUri: '',
  dbName: '',
  urlBase: '',
  backupReplicaDbName: '',
  migrar: false,
};

export type DialogoConexionModo = 'crear' | 'editar';

// ─── Componente principal ─────────────────────────────────────────────────────
