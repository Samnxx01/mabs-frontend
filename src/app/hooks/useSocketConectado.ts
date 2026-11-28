/**
 * @module
 * Estado de conexión del socket de tiempo real, movido tal cual desde RealtimeBadge.
 * Sigue a la instancia vigente: si el socket se crea o se recrea, deja de oír al anterior.
 */
import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';

/** true mientras el socket está conectado. */
export function useSocketConectado(): boolean {
  const [conectado, setConectado] = useState<boolean>(() => Boolean(getSocket()?.connected));

  useEffect(() => {
    let observado: Socket | null = null;
    const alConectar = (): void => setConectado(true);
    const alDesconectar = (): void => setConectado(false);
    const observar = (candidato: Socket | null): void => {
      if (observado === candidato) return;
      observado?.off('connect', alConectar);
      observado?.off('disconnect', alDesconectar);
      observado = candidato;
      candidato?.on('connect', alConectar);
      candidato?.on('disconnect', alDesconectar);
      setConectado(Boolean(candidato?.connected));
    };
    const alCrearSocket = (event: Event): void => observar((event as CustomEvent<Socket>).detail);

    observar(getSocket());
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
    return () => {
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
      observado?.off('connect', alConectar);
      observado?.off('disconnect', alDesconectar);
    };
  }, []);

  return conectado;
}
