import { toast } from 'react-toastify';
import type { ResultadoCorreoAlta } from '@/app/types/acceso/resultadoCorreo';

/** Una cuenta confirmada con correo fallido requiere advertencia; conserva respuestas legacy sin metadata. */
export function avisoResultadoAlta(resultado: ResultadoCorreoAlta | null | undefined, mensajeExito: string) {
  const configuracionPendiente = resultado?.configuracionAlta?.estado === 'pendiente';
  const fallo = configuracionPendiente || resultado?.correoEnvio?.estado === 'pospuesto' || resultado?.correoEnvio?.estado === 'fallido' || resultado?.correoVerificacionEnviado === false;
  return {
    tipo: fallo ? 'warning' as const : 'success' as const,
    mensaje: String(resultado?.msg || resultado?.message || '').trim() || (configuracionPendiente
      ? 'La cuenta se guardó, pero su configuración administrativa está pendiente. Contacta soporte; no repitas el registro.'
      : fallo
      ? 'La cuenta se guardó, pero no se pudo enviar el correo. Contacta soporte; no repitas el registro.'
      : mensajeExito),
  };
}

/** Presenta el resultado confirmado sin lanzar error ni provocar que el formulario vuelva a crear la cuenta. */
export function notificarResultadoAlta(resultado: ResultadoCorreoAlta | null | undefined, mensajeExito: string): void {
  const aviso = avisoResultadoAlta(resultado, mensajeExito);
  toast[aviso.tipo](aviso.mensaje);
}
