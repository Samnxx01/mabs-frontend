export interface InventarioInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  scopes: string[];
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface GobernanzaInvalidadaEvent {
  eventId: string;
  occurredAt: string;
  scopes: Array<'reglas' | 'herencias' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface PedidosAprobadosInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  scopes: string[];
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface NivelesReferidoInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  /** 'niveles' = generaciones y porcentajes · 'alcance' = permisos ver/editar/total de un tenant. */
  scopes: Array<'niveles' | 'alcance' | string>;
  alcance: 'GLOBAL' | 'TENANT_SUPERADMIN' | 'TENANT_GLOBAL' | string;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface MembresiaInvalidadaEvent {
  eventId: string;
  occurredAt: string;
  /** 'mi-membresia' = cambió la membresía del usuario (activación, renovación, vencimiento, estado). */
  scopes: Array<'mi-membresia' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface ComisionesInvalidadasEvent {
  eventId?: string;
  occurredAt?: string;
  /** 'comisiones' = se creó, activó o pagó una comisión del usuario · 'referidos' = puede haber cambiado su red. */
  scopes: Array<'comisiones' | 'referidos' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface PagosMembresiaInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  /** 'pagos-membresia' = cambió una auditoría de pago de membresía (auditoriapagos o auditoriapagoscheck). */
  scopes: Array<'pagos-membresia' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface CorporativoInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  scopes: Array<'representantes' | 'sociedades' | 'sectores' | 'perfil' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

/** Diagnóstico de entorno enviado por el backend al arrancar (solo a superusuarios). */
export interface EntornoAvisoEvent {
  entorno: 'PRODUCCION' | 'LOCAL' | string;
  nivel: 'OK' | 'ADVERTENCIA' | 'CRITICO' | string;
  avisos: Array<{ codigo: string; nivel: string; mensaje: string }>;
  generadoEl: string;
}

/** Aviso de la corrida del cron de réplica hijo → padre (solo superusuarios): fase, modo y contadores, sin datos de conexión. */
export interface ReplicaCronEvent {
  fase: 'INICIO' | 'FIN';
  modo: 'full' | 'incremental';
  conexiones: number;
  ok: number;
  fallidas: number;
  duracionMs: number;
  error: boolean;
  hora: string;
}

export type ReplicaEstadoPaso = 'PENDIENTE' | 'EN_CURSO' | 'OK' | 'ERROR';

/** Una fase de la línea de tiempo de una conexión (planificar, validar, preparar la BD backup, copiar, cerrar). */
export interface ReplicaFaseSeguimiento {
  codigo: string;
  etiqueta: string;
  estado: ReplicaEstadoPaso;
  inicio: string;
  fin: string | null;
  detalle: string;
}

/** Avance de una colección dentro de la copia. */
export interface ReplicaColeccionSeguimiento {
  nombre: string;
  estado: ReplicaEstadoPaso;
  revisados: number;
  totalOrigen: number | null;
  copiados: number;
  error: string | null;
  inicio: string | null;
  fin: string | null;
}

/** Una BD productiva (origen) hacia su BD backup, con sus fases y colecciones. */
export interface ReplicaConexionSeguimiento {
  poolName: string;
  destinoPoolName: string | null;
  backupDbName: string | null;
  estado: 'EN_CURSO' | 'OK' | 'PARCIAL' | 'ERROR';
  /** true: la BD backup se creó en esta corrida; false: ya existía; null: aún no se sabe. */
  baseNueva: boolean | null;
  inicio: string;
  fin: string | null;
  error: string | null;
  fases: ReplicaFaseSeguimiento[];
  colecciones: ReplicaColeccionSeguimiento[];
}

/** Estado completo de una corrida del cron de réplica (por socket «replica-cron:progreso» o guardado en la configuración). */
export interface ReplicaEjecucion {
  runId: string;
  estado: 'EN_CURSO' | 'OK' | 'PARCIAL' | 'ERROR';
  modo: 'full' | 'incremental';
  soloColeccionesSyncGuardadas: boolean;
  inicio: string;
  fin: string | null;
  duracionMs: number | null;
  error: string | null;
  conexiones: ReplicaConexionSeguimiento[];
  resumen: { conexiones: number; colecciones: number; coleccionesOk: number; coleccionesError: number; coleccionesEnCurso: number; documentosCopiados: number };
}

/** Señal de la guardia de dominios: cambió `apisdominios` o `apiconsumosfrontend`. No lleva datos; el cliente reconsulta. */
export interface DominiosInvalidadosEvent {
  eventId?: string;
  occurredAt?: string;
  scopes: Array<'dominios' | 'api-consumos' | string>;
  accion?: string;
  id?: string | null;
  changedBy?: string | null;
}
