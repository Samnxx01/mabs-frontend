import { useInvalidaciones } from './useInvalidaciones';
import { CORPORATIVO_BROWSER_EVENT } from './dataRealtime';
import type { CorporativoInvalidadoEvent } from './realtimeEventTypes';

/** Ejecuta onInvalidado cuando cambia algun scope pedido (o cualquiera si no se indica). */
export function useCorporativoRealtime(
  onInvalidado: (evento: CorporativoInvalidadoEvent) => void | Promise<void>,
  scopes: string[] = [],
): void {
  useInvalidaciones(CORPORATIVO_BROWSER_EVENT, onInvalidado, scopes);
}
