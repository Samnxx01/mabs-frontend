import { useEffect, useRef } from 'react';
import { USUARIOS_AFILIADOS_BROWSER_EVENT } from './dataRealtime';

/**
 * Ejecuta `onInvalidado` cuando el servidor avisa que cambió algún usuario CLIENTE/INVITADO (alta, edición, desactivación o
 * sincronización). La señal no trae datos: se vuelve a consultar con el permiso del usuario. Agrupa avisos (400 ms).
 * EN: Invalidation hook for client/guest user lists.
 */
export function useUsuariosAfiliadosRealtime(onInvalidado: () => void | Promise<void>): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const listener = (): void => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { void Promise.resolve(handlerRef.current()).catch(() => undefined); }, 400);
    };
    window.addEventListener(USUARIOS_AFILIADOS_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(USUARIOS_AFILIADOS_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, []);
}
