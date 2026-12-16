import { useEffect, useRef } from 'react';
import { INVENTARIO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import type { InventarioInvalidadoEvent } from '@/app/realtime/realtimeEventTypes';

export const useInventarioRealtime = (onInvalidado: (evento: InventarioInvalidadoEvent) => void | Promise<void>): void => {
  const handlerRef = useRef(onInvalidado);
  handlerRef.current = onInvalidado;
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: InventarioInvalidadoEvent | null = null;
    let running = false;
    let active = true;
    const ejecutar = async (): Promise<void> => {
      if (!active || running || !pending) return;
      const evento = pending;
      pending = null;
      running = true;
      try {
        await handlerRef.current(evento);
      } catch {
        // El consumidor muestra el error; nuevos avisos siguen disponibles.
      } finally {
        running = false;
        if (active && pending) timeoutId = setTimeout(() => { void ejecutar(); }, 250);
      }
    };
    const listener = (event: Event): void => {
      const incoming = (event as CustomEvent<InventarioInvalidadoEvent>).detail;
      pending = pending ? { ...incoming, scopes: [...new Set([...pending.scopes, ...incoming.scopes])] } : incoming;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { void ejecutar(); }, 250);
    };
    window.addEventListener(INVENTARIO_BROWSER_EVENT, listener);
    return () => {
      active = false;
      pending = null;
      window.removeEventListener(INVENTARIO_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
};
