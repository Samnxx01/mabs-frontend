/**
 * Toast de la ejecución del cron de réplica hijo → padre. El backend avisa por socket (solo a superusuarios) al iniciar y al
 * terminar cada corrida; aquí solo se traduce ese aviso a un mensaje. Sin datos de conexión: únicamente modo y contadores.
 */
import { useEffect } from 'react';
import { toast } from 'react-toastify';
import { REPLICA_CRON_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import type { ReplicaCronEvent } from '@/app/realtime/realtimeEventTypes';
import { mensajeReplicaCron } from './replicaCronMensajes';

export function useAvisoReplicaCron(): void {
  useEffect(() => {
    const alRecibir = (event: Event): void => {
      const detalle = (event as CustomEvent<ReplicaCronEvent>).detail;
      if (!detalle || (detalle.fase !== 'INICIO' && detalle.fase !== 'FIN')) return;
      const { tipo, texto } = mensajeReplicaCron(detalle);
      toast[tipo](texto, { toastId: `replica-cron-${detalle.fase}-${detalle.hora}`, autoClose: tipo === 'info' ? 5000 : 10000 });
    };
    window.addEventListener(REPLICA_CRON_BROWSER_EVENT, alRecibir);
    return () => window.removeEventListener(REPLICA_CRON_BROWSER_EVENT, alRecibir);
  }, []);
}
