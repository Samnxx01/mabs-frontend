import { useEffect } from 'react';
import { toast } from 'react-toastify';
import { getSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';

const EVENTO_ENLACE_ACTIVIDAD = 'enlace:actividad';

type ActividadEnlace = {
  tipo: 'ENTRADA' | 'PAGO_APROBADO' | 'REGISTRO' | 'COMISION';
  pipeline: 'A' | 'B';
  linkCode?: string | null;
  referidoId?: string | null;
  monto?: number | null;
  generacion?: number | null;
  fecha: string;
};

const ORIGEN: Record<ActividadEnlace['pipeline'], string> = {
  A: 'enlace de referidos',
  B: 'generador de enlace de ventas',
};

const moneda = (valor: number): string =>
  valor.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

const mensajeDe = ({ tipo, pipeline, monto, generacion }: ActividadEnlace): string => {
  const origen = `${ORIGEN[pipeline]} (pipeline ${pipeline})`;
  switch (tipo) {
    case 'ENTRADA':
      return `Alguien abrió tu ${origen}.`;
    case 'PAGO_APROBADO':
      return `Se aprobó el pago de un referido de tu ${origen}.`;
    case 'REGISTRO':
      return `Un referido completó su registro (cambió su contraseña) con tu ${origen}.`;
    case 'COMISION':
      return `Se generó una comisión${monto ? ` de ${moneda(monto)}` : ''}${generacion ? ` (generación ${generacion})` : ''} por tu ${origen}.`;
    default:
      return `Hay novedades en tu ${origen}.`;
  }
};

/**
 * Aviso en vivo al dueño de un enlace: llega por socket cuando alguien entra o se registra con su enlace
 * (pipeline A = referidos, pipeline B = ventas). No renderiza nada.
 */
export default function NotificacionesEnlaceReferido(): null {
  useEffect(() => {
    const alLlegar = (actividad: ActividadEnlace): void => {
      const exito = actividad.tipo === 'COMISION' || actividad.tipo === 'PAGO_APROBADO';
      (exito ? toast.success : toast.info)(mensajeDe(actividad), { toastId: `enlace-${actividad.tipo}-${actividad.pipeline}-${actividad.referidoId ?? actividad.fecha}` });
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
  return null;
}
