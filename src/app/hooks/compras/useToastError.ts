/**
 * Muestra como toast el error que la pantalla ya pinta en su recuadro. `toastId` evita duplicados cuando dos
 * avisos repiten el mismo mensaje.
 * EN: Mirrors an on-screen error as a toast.
 */
import { useEffect } from 'react';
import { toast } from 'react-toastify';

export function useToastError(mensaje?: string | null): void {
  useEffect(() => {
    if (mensaje) toast.error(mensaje, { toastId: mensaje });
  }, [mensaje]);
}

/**
 * Muestra un error como toast en el momento en que ocurre (también si es el mismo mensaje de antes). `toastId` evita
 * duplicados mientras el aviso sigue visible.
 * EN: Shows an error toast immediately, deduplicated while visible.
 */
export const notificarError = (mensaje: string): void => {
  toast.error(mensaje, { toastId: mensaje });
};
