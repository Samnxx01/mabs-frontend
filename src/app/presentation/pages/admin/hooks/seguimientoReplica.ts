/**
 * Cálculos puros del seguimiento de la réplica hijo → padre (sin React ni HTTP): porcentajes, etiquetas y estado efectivo.
 * Se mantienen aparte para poder probarlos con `node --test`.
 */
import type { ReplicaColeccionSeguimiento, ReplicaEjecucion } from '../../../../realtime/realtimeEventTypes';

/** Avance de una colección, 0–100. En curso nunca llega a 100: solo «OK» cierra la barra. */
export function porcentajeColeccion(col: Pick<ReplicaColeccionSeguimiento, 'estado' | 'revisados' | 'totalOrigen'>): number {
  if (col.estado === 'OK') return 100;
  if (col.estado === 'PENDIENTE') return 0;
  const total = col.totalOrigen ?? 0;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(99, Math.round((col.revisados / total) * 100)));
}

/** Avance global de la corrida: promedio del avance de todas sus colecciones. */
export function porcentajeEjecucion(run: ReplicaEjecucion): number {
  const colecciones = run.conexiones.flatMap((c) => c.colecciones);
  if (!colecciones.length) return run.estado === 'EN_CURSO' ? 0 : 100;
  const suma = colecciones.reduce((acc, c) => acc + porcentajeColeccion(c), 0);
  return Math.round(suma / colecciones.length);
}

/**
 * Estado que se muestra. Una corrida guardada como «en curso» que ya no llega por socket ni está activa en el servidor
 * se interrumpió (reinicio o caída): no debe verse como si siguiera avanzando.
 */
export function estadoEfectivo(run: ReplicaEjecucion, viva: boolean): 'EN_CURSO' | 'OK' | 'PARCIAL' | 'ERROR' | 'INTERRUMPIDA' {
  if (run.estado === 'EN_CURSO' && !viva) return 'INTERRUMPIDA';
  return run.estado;
}

export const ETIQUETA_ESTADO: Record<string, string> = {
  EN_CURSO: 'En curso', OK: 'Completada', PARCIAL: 'Con fallos', ERROR: 'Con error', INTERRUMPIDA: 'Interrumpida', PENDIENTE: 'Pendiente',
};
