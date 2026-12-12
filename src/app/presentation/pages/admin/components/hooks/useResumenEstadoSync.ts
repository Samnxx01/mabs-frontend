// Datos derivados del diálogo "Estado de sincronización" de una conexión de base de datos.
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Params = Pick<TenantDbManagerEstado, 'resolveSourceConfigIdFromCol' | 'configs' | 'estadoSyncConfig' | 'pool' | 'resolverConfigId'>;

/**
 * @param p Configuración seleccionada, estado del pool y resolutores de ids.
 * @returns Conexión en el pool, cantidad de watchers, colecciones sincronizadas con su origen y cuántas son automáticas.
 */
export function useResumenEstadoSync({ resolveSourceConfigIdFromCol, configs, estadoSyncConfig, pool, resolverConfigId }: Params) {
  const configId = estadoSyncConfig ? resolverConfigId(estadoSyncConfig) : '';
  const poolActual = estadoSyncConfig ? pool?.pool?.[configId] : undefined;
  const watchersDetectados = estadoSyncConfig
    ? (pool?.watchersActivos ?? []).filter((watcher) => String(watcher).startsWith(`${configId}:`))
    : [];
  const sincronizadas = (estadoSyncConfig?.coleccionesSync || []).filter((item) => item.estado);
  const filas = sincronizadas.map((col) => {
    const sourceId = resolveSourceConfigIdFromCol(col);
    return { col, origen: configs.find((cfg) => resolverConfigId(cfg) === sourceId) };
  });

  return {
    poolActual,
    totalWatchers: watchersDetectados.length,
    totalAutoSync: sincronizadas.filter((item) => item.autoSync).length,
    filas,
  };
}
