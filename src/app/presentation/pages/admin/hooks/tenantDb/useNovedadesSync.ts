import { useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDbConfig, type SyncNovedadesResultado } from '@/app/services/tenantDbService';
import { resolveConfigRefId } from '../tenantDbManagerTipos';
import { resolverConfigId, resolveSourceConfigIdFromCol } from './tenantDbCalculos';

/** Estado de la tabla de conexiones (filas abiertas y filtros) y revisión de novedades del origen. */
export function useNovedadesSync() {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Filtro por nombre de colección en la tabla de sync (una entrada por config, key = cfg.iud)
  const [syncFiltroPorConfig, setSyncFiltroPorConfig] = useState<Record<string, string>>({});

  const [novedadesPorConfig, setNovedadesPorConfig] = useState<Record<string, SyncNovedadesResultado>>({});

  const [novedadesLoadingId, setNovedadesLoadingId] = useState<string | null>(null);

  const handleRevisarNovedades = async (config: TenantDbConfig) => {
    const configId = resolverConfigId(config);
    const primeraSyncActiva = (config.coleccionesSync || []).find((item) => item.estado);
    const sourceConfigId = primeraSyncActiva
      ? resolveSourceConfigIdFromCol(primeraSyncActiva)
      : resolveConfigRefId(config.parentTenantDbConfig) || resolveConfigRefId(config.rootTenantDbConfig);

    if (!sourceConfigId) {
      toast.warning('La conexión destino no tiene un origen configurado para revisar novedades');
      return;
    }

    setNovedadesLoadingId(configId);
    try {
      const response = await tenantDbService.revisarNovedades(configId, sourceConfigId);
      setNovedadesPorConfig((prev) => ({ ...prev, [configId]: response.data }));
      if (response.data.totalPendientes > 0) {
        toast.info(response.msg);
      } else {
        toast.success('Todas las colecciones están actualizadas');
      }
      setExpandedRows((prev) => new Set(prev).add(config.iud));
    } catch (error: unknown) {
      toast.error((error as Error)?.message ?? 'No se pudieron revisar las novedades');
    } finally {
      setNovedadesLoadingId((actual) => (actual === configId ? null : actual));
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return {
    expandedRows,
    syncFiltroPorConfig,
    setSyncFiltroPorConfig,
    novedadesPorConfig,
    novedadesLoadingId,
    handleRevisarNovedades,
    toggleExpand,
  };
}
