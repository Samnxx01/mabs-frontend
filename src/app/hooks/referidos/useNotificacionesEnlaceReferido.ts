/**
 * @module
 * Suscripción al aviso de actividad de los enlaces del usuario, movida tal cual desde NotificacionesEnlaceReferido.
 */
import { useEffect } from 'react';
import { toast } from 'react-toastify';
import { getSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';
import { esActividadDeExito, idAvisoEnlace, mensajeDe, type ActividadEnlace } from '@/app/services/referidos/avisoEnlaceActividad';

const EVENTO_ENLACE_ACTIVIDAD = 'enlace:actividad';

/** Muestra un toast por cada actividad que llega por el socket vigente. */
export function useNotificacionesEnlaceReferido(): void {
  useEffect(() => {
    const alLlegar = (actividad: ActividadEnlace): void => {
      (esActividadDeExito(actividad) ? toast.success : toast.info)(mensajeDe(actividad), { toastId: idAvisoEnlace(actividad) });
    };
    let observado = getSocket();
    observado?.on(EVENTO_ENLACE_ACTIVIDAD, alLlegar);
    // La instancia del socket puede crearse (o recrearse al iniciar sesión) después de montar el componente.
    const alCrearSocket = (evento: Event): void => {
      const socket = (evento as CustomEvent).detail;
      if (!socket || socket === observado) return;
      observado?.off(EVENTO_ENLACE_ACTIVIDAD, alLlegar);
      observado = socket;
      observado?.on(EVENTO_ENLACE_ACTIVIDAD, alLlegar);
    };
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
    return () => {
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
      observado?.off(EVENTO_ENLACE_ACTIVIDAD, alLlegar);
    };
  }, []);
}
