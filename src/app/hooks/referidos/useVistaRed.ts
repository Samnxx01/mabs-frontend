import { useState } from 'react';

export type VistaRed = 'mapa' | 'lista';
/** Vista del árbol: mapa por defecto; en pantallas angostas empieza en lista, donde el mapa quedaría apretado. */
export function useVistaRed() {
  return useState<VistaRed>(() => (window.matchMedia?.('(max-width: 639px)').matches ? 'lista' : 'mapa'));
}
