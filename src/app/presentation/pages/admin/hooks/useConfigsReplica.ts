import { useEffect, useState } from 'react';
import { tenantDbService, type TenantDbConfig } from '@/app/services/tenantDbService';

/**
 * Conexiones activas parametrizadas, base de los selectores «BD productiva» y «Conexión destino».
 * Las llamadas HTTP van por el servicio; el componente solo pinta lo que devuelve.
 */
export function useConfigsReplica(habilitado: boolean) {
  const [configs, setConfigs] = useState<TenantDbConfig[]>([]);
  const [cargando, setCargando] = useState(habilitado);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!habilitado) return undefined;
    let cancelado = false;
    setCargando(true);
    tenantDbService.listarActivos()
      .then((r) => { if (!cancelado) { setConfigs(r.data ?? []); setError(null); } })
      .catch((e: unknown) => { if (!cancelado) setError(e instanceof Error ? e.message : 'No se pudieron cargar las conexiones'); })
      .finally(() => { if (!cancelado) setCargando(false); });
    return () => { cancelado = true; };
  }, [habilitado]);

  return { configs, cargando, error };
}
