import type { TiemposPagoWompi } from '@/app/services/tiemposWompiService';
export type PlazoWompi = { inicio: number | null; duracion: number | null };
export function actualizarPlazoWompi(plazo: PlazoWompi, tiempos?: TiemposPagoWompi, ahora = Date.now()): void {
  if (!tiempos?.configurado || !Number.isFinite(tiempos.esperaConfirmacionMs) || Number(tiempos.esperaConfirmacionMs) <= 0) return;
  plazo.inicio ??= ahora;
  plazo.duracion = Number(tiempos.esperaConfirmacionMs);
}
export function plazoWompiAgotado(plazo: PlazoWompi, intentos: number, maxIntentos: number, ahora = Date.now()): boolean {
  return plazo.inicio !== null && plazo.duracion !== null ? ahora - plazo.inicio >= plazo.duracion : intentos >= maxIntentos;
}
export function intervaloPlazoWompi(plazo: PlazoWompi, intervalo: number, ahora = Date.now()): number {
  return plazo.inicio !== null && plazo.duracion !== null
    ? Math.min(intervalo, Math.max(1, plazo.inicio + plazo.duracion - ahora)) : intervalo;
}
