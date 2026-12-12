import { type TenantDbConfig, type SyncColeccion } from '@/app/services/tenantDbService';

/** Cálculos sin estado del administrador de bases de datos por tenant. */

/** Identificador de una configuración de conexión. */
export function resolverConfigId(config: TenantDbConfig): string {
  return config.iud;
}

/** Id de la conexión origen de una colección sincronizada (referencia cruda o populada). */
export const resolveSourceConfigIdFromCol = (col: SyncColeccion): string => {
    if (typeof col.sourceConfigId === 'string') return col.sourceConfigId;
    return col.sourceConfigId?.iud || col.sourceConfigId?._id || '';
};

/** Filtro JSON escrito por el usuario; vacío equivale a sin filtro. Lanza si no es JSON válido. */
export const parseSyncFiltro = (rawInput: string) => {
    const raw = String(rawInput || '').trim();
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error('El filtro JSON no es valido');
    }
};

/** KPIs de la migración: agregados sobre todas las conexiones/colecciones, no solo el pool en memoria. */
export function calcularMetricasMigracion(configs: TenantDbConfig[], pool: { watchersActivos: string[] } | null) {
  const coleccionesTodas = configs.flatMap(cfg => cfg.coleccionesSync ?? []);
  const coleccionesActivas = coleccionesTodas.filter(c => c.estado);
  const enVivo = coleccionesActivas.filter(c => c.autoSync).length;
  const ultimoSyncMs = coleccionesActivas.reduce((max, c) => {
    if (!c.ultimoSyncAt) return max;
    const t = new Date(c.ultimoSyncAt).getTime();
    return Number.isFinite(t) && t > max ? t : max;
  }, 0);

  return {
    totalConexiones: configs.length,
    conexionesActivas: configs.filter(c => c.estado).length,
    coleccionesSincronizadas: coleccionesActivas.length,
    enVivo,
    manual: coleccionesActivas.length - enVivo,
    migracionesFallidas: configs.filter(c => c.migrationStatus === 'fallida').length,
    migracionesPendientes: configs.filter(c => c.migrationStatus === 'pendiente' || c.migrationStatus === 'en_proceso').length,
    watchersActivos: pool?.watchersActivos.length ?? 0,
    ultimoSyncAt: ultimoSyncMs ? new Date(ultimoSyncMs) : null,
  };
}
