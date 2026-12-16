import { useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket, reconectarSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';

/** Una recarga en curso y una posterior como maximo; no dispara POST de sincronizacion. */
export function useCarritoRealtime(recargar: () => Promise<void>): void {
  const handler = useRef(recargar);
  handler.current = recargar;
  useEffect(() => {
    let observed: Socket | null = null;
    let active = true, running = false, pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (!active) return;
      pending = true;
      if (running || timer !== undefined) return;
      timer = setTimeout(async () => {
        timer = undefined; running = true; pending = false;
        try { await handler.current(); } catch { /* Se conserva el carrito visible. */ }
        finally { running = false; if (active && pending) refresh(); }
      }, 250);
    };
    const observe = (socket: Socket | null) => {
      if (socket === observed) return;
      observed?.off('carrito:actualizado', refresh);
      observed?.off('connect', refresh);
      observed = socket;
      observed?.on('carrito:actualizado', refresh);
      observed?.on('connect', refresh);
    };
    const onCreated = (event: Event) => observe((event as CustomEvent<Socket>).detail);
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, onCreated);
    observe(getSocket() ?? reconectarSocket());
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, onCreated);
      observed?.off('carrito:actualizado', refresh);
      observed?.off('connect', refresh);
    };
  }, []);
}
