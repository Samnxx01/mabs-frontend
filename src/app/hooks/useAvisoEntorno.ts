/**
 * Diagnóstico de entorno recibido por socket: cuándo mostrarlo y recordar que se descartó en esta sesión.
 */
import { useEffect, useState } from 'react';
import { ENTORNO_AVISO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import type { EntornoAvisoEvent } from '@/app/realtime/realtimeEventTypes';

const CLAVE_DESCARTADO = 'mabs:entorno-aviso-descartado';
const ETIQUETAS: Record<string, string> = { PRODUCCION: 'Producción', LOCAL: 'Local', QA: 'QA / Pruebas', REMOTO: 'Remoto' };

const leerDescartado = (): string => {
  try { return sessionStorage.getItem(CLAVE_DESCARTADO) || ''; } catch { return ''; }
};
const guardarDescartado = (valor: string): void => {
  try { sessionStorage.setItem(CLAVE_DESCARTADO, valor); } catch { /* sin almacenamiento: el aviso reaparece, no es grave */ }
};

export function useAvisoEntorno() {
  const [aviso, setAviso] = useState<EntornoAvisoEvent | null>(null);

  useEffect(() => {
    const alRecibir = (event: Event): void => {
      const detalle = (event as CustomEvent<EntornoAvisoEvent>).detail;
      if (!detalle || detalle.nivel === 'OK' || !Array.isArray(detalle.avisos)) { setAviso(null); return; }
      if (leerDescartado() === detalle.generadoEl) return;
      setAviso(detalle);
    };
    window.addEventListener(ENTORNO_AVISO_BROWSER_EVENT, alRecibir);
    return () => window.removeEventListener(ENTORNO_AVISO_BROWSER_EVENT, alRecibir);
  }, []);

  const cerrar = (): void => {
    if (aviso) guardarDescartado(aviso.generadoEl);
    setAviso(null);
  };

  return {
    aviso,
    critico: aviso?.nivel === 'CRITICO',
    etiquetaEntorno: aviso ? ETIQUETAS[aviso.entorno] || aviso.entorno : '',
    cerrar,
  };
}
