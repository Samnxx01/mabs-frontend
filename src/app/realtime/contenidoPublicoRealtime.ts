import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { resolverSocketUrl } from '@/app/socket/socketService';

/** Evento de ventana que repite los avisos del canal público del servidor. */
export const CONTENIDO_PUBLICO_EVENT = 'mabs:contenido-publico-actualizado';

const NAMESPACE_PUBLICO = '/publico';
const EVENTO_SERVIDOR = 'contenido-publico-actualizado';
const DEBOUNCE_MS = 150;

let socketPublico: Socket | null = null;

/**
 * Conecta (una sola vez) al canal público del servidor. No requiere sesión: así los visitantes reciben
 * los cambios del admin sin recargar. El canal solo trae el nombre del recurso que cambió, nunca datos.
 * Devuelve la función para cerrar la conexión.
 */
export const iniciarContenidoPublicoRealtime = (): (() => void) => {
  if (!socketPublico) {
    const s = io(`${resolverSocketUrl()}${NAMESPACE_PUBLICO}`, {
      transports: ['websocket', 'polling'],
      path: '/socket.io',
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 15_000,
    });
    const refrescarRutas = (): void => {
      window.dispatchEvent(new CustomEvent('mabs:gobernanza-invalidada', {
        detail: { scopes: ['vistas'] },
      }));
    };
    s.on('gobernanza:invalidada', refrescarRutas);
    // Reconsultar al conectar tambien recupera cambios ocurridos sin conexion.
    s.on('connect', refrescarRutas);
    s.on(EVENTO_SERVIDOR, (payload: { recurso?: string }) => {
      const recurso = String(payload?.recurso || '').trim();
      if (!recurso) return;
      window.dispatchEvent(new CustomEvent(CONTENIDO_PUBLICO_EVENT, { detail: { recurso } }));
    });
    socketPublico = s;
  }

  return () => {
    socketPublico?.disconnect();
    socketPublico = null;
  };
};

/**
 * Ejecuta `alCambiar` (sin avisos al usuario) cada vez que el admin modifica el `recurso` indicado.
 * Se usa para volver a pedir en silencio el contenido público correspondiente.
 */
export const useContenidoPublicoEnVivo = (recurso: string, alCambiar: () => void): void => {
  const alCambiarRef = useRef(alCambiar);
  alCambiarRef.current = alCambiar;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handler = (evento: Event): void => {
      const cambiado = (evento as CustomEvent<{ recurso?: string }>).detail?.recurso;
      if (cambiado !== recurso) return;
      // Varios guardados seguidos se agrupan en una sola recarga.
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; alCambiarRef.current(); }, DEBOUNCE_MS);
    };
    window.addEventListener(CONTENIDO_PUBLICO_EVENT, handler);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(CONTENIDO_PUBLICO_EVENT, handler);
    };
  }, [recurso]);
};
