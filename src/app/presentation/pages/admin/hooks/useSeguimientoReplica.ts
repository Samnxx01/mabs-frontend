import { useEffect, useState } from 'react';
import { REPLICA_CRON_PROGRESO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import type { ReplicaEjecucion } from '@/app/realtime/realtimeEventTypes';

export interface SeguimientoReplicaEstado {
  run: ReplicaEjecucion | null;
  /** true si la corrida está activa ahora (llegó por socket o el servidor la reporta en curso). */
  viva: boolean;
}

/**
 * Seguimiento de la réplica hijo → padre: parte de lo que devolvió la API (corrida activa o última guardada) y se actualiza
 * con cada aviso por socket. Solo muestra datos; no consulta nada por su cuenta.
 * @param inicial Corrida que trajo la API al cargar la pantalla (null si aún no hay).
 */
export function useSeguimientoReplica(inicial: SeguimientoReplicaEstado | null): SeguimientoReplicaEstado {
  const [estado, setEstado] = useState<SeguimientoReplicaEstado | null>(null);
  // Si ya llegó un aviso por socket, manda sobre lo que trajo la API (más reciente).
  const efectivo = estado ?? inicial ?? { run: null, viva: false };

  useEffect(() => {
    const alRecibir = (event: Event): void => {
      const run = (event as CustomEvent<ReplicaEjecucion>).detail;
      if (!run || !Array.isArray(run.conexiones)) return;
      setEstado({ run, viva: run.estado === 'EN_CURSO' });
    };
    window.addEventListener(REPLICA_CRON_PROGRESO_BROWSER_EVENT, alRecibir);
    return () => window.removeEventListener(REPLICA_CRON_PROGRESO_BROWSER_EVENT, alRecibir);
  }, []);

  return efectivo;
}
