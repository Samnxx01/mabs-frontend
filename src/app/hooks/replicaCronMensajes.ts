/** Textos del toast de la réplica hijo → padre. Funciones puras (sin React) para poder probarlas con `node --test`. */
import type { ReplicaCronEvent } from '../realtime/realtimeEventTypes';

const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;

/** Duración legible: «850 ms», «12 s» o «3 min 5 s». */
export function formatearDuracionReplica(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
}

/** Mensaje y tipo de toast para un aviso del backend. */
export function mensajeReplicaCron(e: ReplicaCronEvent): { tipo: 'info' | 'success' | 'warning' | 'error'; texto: string } {
  const modo = e.modo === 'full' ? 'completa' : 'incremental';
  if (e.fase === 'INICIO') return { tipo: 'info', texto: `Réplica hijo → padre iniciada (${modo}).` };
  if (e.error) return { tipo: 'error', texto: 'La réplica hijo → padre terminó con error. Revisa el registro del servidor.' };
  const duracion = formatearDuracionReplica(e.duracionMs);
  if (e.fallidas > 0) return { tipo: 'warning', texto: `Réplica hijo → padre terminada con fallos: ${e.ok} de ${plural(e.conexiones, 'conexión', 'conexiones')} correctas (${duracion}).` };
  return { tipo: 'success', texto: `Réplica hijo → padre completada (${modo}): ${plural(e.conexiones, 'conexión', 'conexiones')} en ${duracion}.` };
}
