import { useEffect, useRef } from 'react';
import { COMISIONES_BROWSER_EVENT } from './dataRealtime';
import type { ComisionesInvalidadasEvent } from './realtimeEventTypes';

/**
 * Ejecuta onInvalidado cuando cambian las comisiones o la red de referidos del usuario de la sesión (aprobación de pago,
 * activación de cuenta, pago de comisión). Agrupa avisos seguidos en una sola consulta.
 */
export function useComisionesRealtime(
  onInvalidado: (evento: ComisionesInvalidadasEvent) => void | Promise<void>,
  enabled = true,
): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  const enabledRef = useRef(enabled);
  useEffect(() => { enabledRef.current = enabled; }); // refleja la última versión sin escribir el ref durante el render

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: ComisionesInvalidadasEvent | null = null;

    const listener = (event: Event): void => {
      if (!enabledRef.current) return;
      pending = (event as CustomEvent<ComisionesInvalidadasEvent>).detail;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const next = pending;
        pending = null;
        if (next && enabledRef.current) void Promise.resolve(handlerRef.current(next)).catch(() => undefined);
      }, 400);
    };

    window.addEventListener(COMISIONES_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(COMISIONES_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
}
