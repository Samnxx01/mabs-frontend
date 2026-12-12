import { useEffect, useRef } from 'react';
import { API_CONSUMOS_BROWSER_EVENT, DOMINIOS_BROWSER_EVENT } from './dataRealtime';
import type { DominiosInvalidadosEvent } from './realtimeEventTypes';

/**
 * Hook de tiempo real de la guardia de dominios: ejecuta `onInvalidado` cuando el backend avisa (por socket) que cambió
 * `apisdominios` (scope 'dominios') o `apiconsumosfrontend` (scope 'api-consumos'). Sin scopes escucha ambos.
 * Solo invalida: el llamador vuelve a consultar con su service. Agrupa avisos seguidos (300 ms).
 * EN: Realtime hook for domain/endpoint catalog invalidation.
 */
export function useDominiosRealtime(
  onInvalidado: (evento: DominiosInvalidadosEvent) => void | Promise<void>,
  scopes: Array<'dominios' | 'api-consumos'> = ['dominios', 'api-consumos'],
): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  const scopesKey = scopes.join('|');

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const eventos = [
      ...(scopesKey.includes('dominios') ? [DOMINIOS_BROWSER_EVENT] : []),
      ...(scopesKey.includes('api-consumos') ? [API_CONSUMOS_BROWSER_EVENT] : []),
    ];
    const listener = (event: Event): void => {
      const incoming = (event as CustomEvent<DominiosInvalidadosEvent>).detail ?? { scopes: [] };
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { void Promise.resolve(handlerRef.current(incoming)).catch(() => undefined); }, 300);
    };
    eventos.forEach((nombre) => window.addEventListener(nombre, listener));
    return () => {
      eventos.forEach((nombre) => window.removeEventListener(nombre, listener));
      clearTimeout(timeoutId);
    };
  }, [scopesKey]);
}
