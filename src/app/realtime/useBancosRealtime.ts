import { useEffect, useRef } from 'react';
import { BANCOS_BROWSER_EVENT, type FuenteCatalogoBancario } from './bancosRealtimeEvents';

/** Agrupa avisos de la fuente solicitada; al desactivar/desmontar quita listener y trabajo diferido. */
export function useBancosRealtime(fuente: FuenteCatalogoBancario, onInvalidado: () => void | Promise<void>, enabled = true): void {
  const callback = useRef(onInvalidado);
  useEffect(() => { callback.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  useEffect(() => {
    if (!enabled) return;
    let vigente = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener = (event: Event) => {
      const scopes = (event as CustomEvent<{ scopes?: string[] }>).detail?.scopes;
      if (!Array.isArray(scopes) || !scopes.some(scope => scope === fuente || scope === '*')) return;
      clearTimeout(timer);
      timer = setTimeout(() => { void Promise.resolve().then(() => { if (vigente) return callback.current(); }).catch(() => undefined); }, 200);
    };
    window.addEventListener(BANCOS_BROWSER_EVENT, listener);
    return () => { vigente = false; clearTimeout(timer); window.removeEventListener(BANCOS_BROWSER_EVENT, listener); };
  }, [fuente, enabled]);
}
