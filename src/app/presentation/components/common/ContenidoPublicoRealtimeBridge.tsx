import { useEffect } from 'react';
import { iniciarContenidoPublicoRealtime } from '@/app/realtime/contenidoPublicoRealtime';

/** Mantiene abierto el canal de cambios de contenido público durante toda la visita. No muestra nada. */
export default function ContenidoPublicoRealtimeBridge(): null {
  useEffect(() => iniciarContenidoPublicoRealtime(), []);
  return null;
}
