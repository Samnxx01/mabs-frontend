import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';

export type EstadoSocket = 'connected' | 'connecting' | 'disconnected';

const estadoDe = (socket: Socket | null): EstadoSocket => {
  if (!socket) return 'disconnected';
  if (socket.connected) return 'connected';
  return socket.active ? 'connecting' : 'disconnected';
};

/**
 * Estado en vivo de la conexión Socket.IO global (la que entrega los avisos de tiempo real).
 * Reacciona a conexión, desconexión, errores y a que el socket se cree después de montar el componente.
 */
export function useEstadoSocket(): EstadoSocket {
  const [estado, setEstado] = useState<EstadoSocket>(() => estadoDe(getSocket()));

  useEffect(() => {
    let socketActual: Socket | null = null;
    const actualizar = (): void => setEstado(estadoDe(socketActual));

    const enlazar = (socket: Socket | null): void => {
      if (socketActual) {
        socketActual.off('connect', actualizar);
        socketActual.off('disconnect', actualizar);
        socketActual.off('connect_error', actualizar);
      }
      socketActual = socket;
      if (socket) {
        socket.on('connect', actualizar);
        socket.on('disconnect', actualizar);
        socket.on('connect_error', actualizar);
      }
      actualizar();
    };

    enlazar(getSocket());
    const alCrearSocket = (evento: Event): void => enlazar((evento as CustomEvent<Socket>).detail);
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);

    return () => {
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
      enlazar(null);
    };
  }, []);

  return estado;
}
