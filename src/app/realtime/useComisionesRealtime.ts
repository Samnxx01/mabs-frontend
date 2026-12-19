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
  handlerRef.current = onInvalidado;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: ComisionesInvalidadasEvent | null = null;
    let enCurso = false;
    let activo = true;

    const ejecutar = async (): Promise<void> => {
      if (!activo || enCurso || !enabledRef.current || !pending) return;
      const next = pending;
      pending = null;
      enCurso = true;
      try {
        await handlerRef.current(next);
      } catch { /* la siguiente invalidacion puede volver a consultar */ }
      finally {
        enCurso = false;
        if (activo && pending && enabledRef.current) {
          clearTimeout(timeoutId);
          timeoutId = setTimeout(() => { void ejecutar(); }, 400);
        }
      }
    };

    const listener = (event: Event): void => {
      if (!enabledRef.current) return;
      pending = (event as CustomEvent<ComisionesInvalidadasEvent>).detail;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { void ejecutar(); }, 400);
    };

    window.addEventListener(COMISIONES_BROWSER_EVENT, listener);
    return () => {
      activo = false;
      pending = null;
      window.removeEventListener(COMISIONES_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
}
