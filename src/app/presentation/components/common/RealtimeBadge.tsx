import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';

/** Indica si el socket de tiempo real esta conectado (colores de la paleta parametrizada). */
export function RealtimeBadge() {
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

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2 py-0.5 text-xs font-medium text-foreground"
      title={conectado ? 'Socket conectado: los cambios se reflejan al instante' : 'Sin conexion en tiempo real'}
    >
      <span className={`h-2 w-2 rounded-full ${conectado ? 'animate-pulse bg-accent' : 'bg-muted'}`} />
      {conectado ? 'En vivo' : 'Sin conexión'}
    </span>
  );
}
