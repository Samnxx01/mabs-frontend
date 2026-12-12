import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { PARAMETRIZACION_BROWSER_EVENT } from './dataRealtime';
/** Solo recibe invalidaciones. La recarga conserva la autorizacion REST del usuario. */
export function useParametrizacionRealtime(scopes: string[], recargar: () => unknown, enabled = true, dirty = false): void {
  const actual = useRef({ scopes, recargar, enabled, dirty });
  useEffect(() => { actual.current = { scopes, recargar, enabled, dirty }; }); // refleja la última versión sin escribir el ref durante el render
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener = (event: Event) => {
      const incoming = (event as CustomEvent<{ scopes?: string[] }>).detail?.scopes || [];
      const state = actual.current;
      if (!state.enabled || !incoming.some((scope) => scope === '*' || state.scopes.includes(scope))) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const current = actual.current;
        if (!current.enabled) return;
        if (current.dirty) {
          toast.info('La parametrización cambió en otra sesión. Recarga o vuelve a abrir el formulario para actualizarlo; tus cambios siguen intactos.', { toastId: 'parametrizacion-cambio-remoto' });
          return;
        }
        void Promise.resolve(current.recargar()).catch(() => undefined);
      }, 250);
    };
    window.addEventListener(PARAMETRIZACION_BROWSER_EVENT, listener);
    return () => { clearTimeout(timer); window.removeEventListener(PARAMETRIZACION_BROWSER_EVENT, listener); };
  }, []);
}
