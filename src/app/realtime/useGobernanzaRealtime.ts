import { useInvalidaciones } from './useInvalidaciones';
import { GOBERNANZA_BROWSER_EVENT } from './dataRealtime';
import type { GobernanzaInvalidadaEvent } from './realtimeEventTypes';

export function useGobernanzaRealtime(
  onInvalidado: (evento: GobernanzaInvalidadaEvent) => void | Promise<void>,
): void {
  useInvalidaciones(GOBERNANZA_BROWSER_EVENT, onInvalidado);
}
