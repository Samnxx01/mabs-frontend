import { type MigrationStatus } from '@/app/services/contenedorParametrizacionService';

/** Tipos, constantes y utilidades de ContenedorParametrizacion, separados del componente y de su hook. */
export const toSlug = (v: string) =>
  v.trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');


export const resolveId = (v: { iud?: string; _id?: string } | string | null | undefined): string => {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return v.iud || v._id || '';
};


export const MIGRATION_BADGE: Record<MigrationStatus, { label: string; cls: string }> = {
  pendiente: { label: 'Pendiente', cls: 'bg-warning/10 text-warning' },
  en_proceso: { label: 'En proceso', cls: 'bg-info/10 text-info' },
  completada: { label: 'Migrada', cls: 'bg-success/10 text-success' },
  fallida: { label: 'Fallida', cls: 'bg-destructive/10 text-destructive' },
};

// ─── Form contenedor ──────────────────────────────────────────────────────────


export interface ContenedorForm {
  nombre: string;
  slug: string;
  parentContenedorId: string;
  apisDominiosId: string;
  dominioFrontend: string;
  descripcion: string;
}


export const CONTENEDOR_EMPTY: ContenedorForm = {
  nombre: '',
  slug: '',
  parentContenedorId: '',
  apisDominiosId: '',
  dominioFrontend: '',
  descripcion: '',
};

// ─── Form conexión BD ─────────────────────────────────────────────────────────


export interface DbForm {
  poolName: string;
  mongoUri: string;
  dbName: string;
  urlBase: string;
  parentTenantDbConfigId: string;
  backupReplicaDbName: string;
}


export const DB_EMPTY: DbForm = {
  poolName: '',
  mongoUri: '',
  dbName: '',
  urlBase: '',
  parentTenantDbConfigId: '',
  backupReplicaDbName: '',
};

// ─── Componente ───────────────────────────────────────────────────────────────
