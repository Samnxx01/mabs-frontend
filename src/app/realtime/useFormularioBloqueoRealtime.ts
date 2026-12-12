import { useEffect, useRef } from 'react';
import { FORMULARIO_BLOQUEO_BROWSER_EVENT } from './dataRealtime';

/**
 * Ejecuta `onCambio` cuando el servidor avisa (por socket) que un formulario fue tomado, liberado o desbloqueado.
 * Solo invalida: el llamador vuelve a consultar con su service. Agrupa avisos seguidos (300 ms). Reemplaza el polling de la lista de bloqueos.
 * EN: Runs `onCambio` when a form lock changes; invalidation only, debounced.
 */
export function useFormularioBloqueoRealtime(onCambio: () => void | Promise<void>, enabled = true): void {
  const handlerRef = useRef(onCambio);
  useEffect(() => { handlerRef.current = onCambio; }); // refleja la última versión sin escribir el ref durante el render
  useEffect(() => {
    if (!enabled) return undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const listener = (): void => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { void Promise.resolve(handlerRef.current()).catch(() => undefined); }, 300);
    };
    window.addEventListener(FORMULARIO_BLOQUEO_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(FORMULARIO_BLOQUEO_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, [enabled]);
}
