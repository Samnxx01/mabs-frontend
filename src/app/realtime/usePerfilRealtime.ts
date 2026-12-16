import { useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket, reconectarSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';

const EVENTO_PERFIL_ACTUALIZADO = 'perfil:actualizado';

/** Cada pestaña reconsulta con su propia sesion; el aviso no contiene datos personales. */
export function usePerfilRealtime(enabled: boolean, onActualizado: () => Promise<void>, recurso = 'personal'): void {
  const handler = useRef(onActualizado);
  handler.current = onActualizado;

  useEffect(() => {
    if (!enabled) return;
    let observed: Socket | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    let running = false;
    let pending = false;
    const refresh = () => {
      if (!active) return;
      pending = true;
      // Una consulta en curso y, como maximo, otra al terminar para recoger cambios posteriores.
      if (running || timer !== undefined) return;
      timer = setTimeout(async () => {
        timer = undefined;
        running = true;
        pending = false;
        try { await handler.current(); } catch { /* El consumidor conserva sus datos y maneja el error. */ }
        finally {
          running = false;
          if (pending) refresh();
        }
      }, 250);
    };
    const onInvalidado = (evento?: { recurso?: string }) => {
      if (evento?.recurso === recurso) refresh();
    };
    const observe = (candidate: Socket | null) => {
      if (candidate === observed) return;
      observed?.off(EVENTO_PERFIL_ACTUALIZADO, onInvalidado);
      observed?.off('connect', refresh);
      observed = candidate;
      observed?.on(EVENTO_PERFIL_ACTUALIZADO, onInvalidado);
      observed?.on('connect', refresh);
    };
    const onCreated = (event: Event) => observe((event as CustomEvent<Socket>).detail);
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, onCreated);
    observe(getSocket() ?? reconectarSocket());
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, onCreated);
      observed?.off(EVENTO_PERFIL_ACTUALIZADO, onInvalidado);
      observed?.off('connect', refresh);
    };
  }, [enabled, recurso]);
}
