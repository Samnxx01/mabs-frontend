/**
 * Tipo de un bloque de ayuda: un título y sus puntos. Dato puro, sin dependencias.
 * EN: Help block type (pure data).
 */
export interface BloqueAyuda {
  titulo: string;
  puntos: readonly string[];
}
