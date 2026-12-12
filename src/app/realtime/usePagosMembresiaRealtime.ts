import { useEffect, useRef } from 'react';
import { PAGOS_MEMBRESIA_BROWSER_EVENT } from './dataRealtime';
import type { PagosMembresiaInvalidadoEvent } from './realtimeEventTypes';

/** Ejecuta onInvalidado cuando cambia una auditoría de pago de membresía (pagos o checkout). Agrupa avisos seguidos. */
export function usePagosMembresiaRealtime(
  onInvalidado: (evento: PagosMembresiaInvalidadoEvent) => void | Promise<void>,
  enabled = true,
): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  const enabledRef = useRef(enabled);
  useEffect(() => { enabledRef.current = enabled; }); // refleja la última versión sin escribir el ref durante el render

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: PagosMembresiaInvalidadoEvent | null = null;

    const listener = (event: Event): void => {
      if (!enabledRef.current) return;
      pending = (event as CustomEvent<PagosMembresiaInvalidadoEvent>).detail;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const next = pending;
        pending = null;
        if (next && enabledRef.current) void Promise.resolve(handlerRef.current(next)).catch(() => undefined);
      }, 500);
    };

    window.addEventListener(PAGOS_MEMBRESIA_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(PAGOS_MEMBRESIA_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
}
