import { useEffect, useRef } from 'react';
import { MEMBRESIA_BROWSER_EVENT } from './dataRealtime';
import type { MembresiaInvalidadaEvent } from './realtimeEventTypes';

/** Ejecuta onInvalidado cuando cambia la membresía del usuario de la sesión (activación, renovación, vencimiento, estado). */
export function useMembresiaRealtime(
  onInvalidado: (evento: MembresiaInvalidadaEvent) => void | Promise<void>,
): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: MembresiaInvalidadaEvent | null = null;

    const listener = (event: Event): void => {
      pending = (event as CustomEvent<MembresiaInvalidadaEvent>).detail;
      // Varios cambios seguidos (activar, facturar, marcar) se agrupan en una sola consulta.
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const next = pending;
        pending = null;
        if (next) void Promise.resolve(handlerRef.current(next)).catch(() => undefined);
      }, 400);
    };

    window.addEventListener(MEMBRESIA_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(MEMBRESIA_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
}
