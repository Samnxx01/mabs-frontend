import { useNotificacionesEnlaceReferido } from '@/app/hooks/referidos/useNotificacionesEnlaceReferido';

/**
 * Aviso en vivo al dueño de un enlace: llega por socket cuando alguien entra o se registra con su enlace
 * (pipeline A = referidos, pipeline B = ventas). No renderiza nada.
 */
export default function NotificacionesEnlaceReferido(): null {
  useNotificacionesEnlaceReferido();
  return null;
}
