import { useEffect, useState } from 'react';
import { tenantDbService, type TenantDbConfig } from '@/app/services/tenantDbService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

/**
 * Conexiones activas que alimentan el panel de destinos de la copia hijo → padre.
 * @returns Conexiones (null mientras se consultan) y el error de la primera carga.
 */
export function useDestinosSubidaJerarquia() {
  const [configs, setConfigs] = useState<TenantDbConfig[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const consultar = () => tenantDbService.listarActivos().then((r) => {
    setConfigs(r.data ?? []);
    setError(null);
  });

  useEffect(() => {
    consultar()
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No se pudo cargar'));
  }, []);

  // Cambió una conexión en otra sesión: se actualiza la lista sin tocar los orígenes marcados.
  useEventoRealtime('tenantDb', () => {
    consultar().catch(() => { /* se conserva la lista visible */ });
  });

  return { configs, error };
}
