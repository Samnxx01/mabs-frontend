import { useEffect, useRef } from 'react';
import { PEDIDOS_APROBADOS_BROWSER_EVENT } from './dataRealtime';
import type { PedidosAprobadosInvalidadoEvent } from './realtimeEventTypes';

export function usePedidosAprobadosRealtime(
  onInvalidado: (evento: PedidosAprobadosInvalidadoEvent) => void | Promise<void>,
): void {
  const handlerRef = useRef(onInvalidado);
  handlerRef.current = onInvalidado;

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: PedidosAprobadosInvalidadoEvent | null = null;
    let running = false;
    let active = true;
    const ejecutar = async (): Promise<void> => {
      if (!active || running || !pending) return;
      const evento = pending;
      pending = null;
      running = true;
      try { await handlerRef.current(evento); } catch { /* El consumidor maneja el error. */ }
      finally {
        running = false;
        if (active && pending) timeoutId = setTimeout(() => { void ejecutar(); }, 300);
      }
    };
    const listener = (event: Event): void => {
      const incoming = (event as CustomEvent<PedidosAprobadosInvalidadoEvent>).detail;
      pending = pending
        ? { ...incoming, scopes: [...new Set([...pending.scopes, ...incoming.scopes])] }
        : incoming;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { void ejecutar(); }, 300);
    };

    window.addEventListener(PEDIDOS_APROBADOS_BROWSER_EVENT, listener);
    return () => {
      active = false;
      pending = null;
      window.removeEventListener(PEDIDOS_APROBADOS_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
}
