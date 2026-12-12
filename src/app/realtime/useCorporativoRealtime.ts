import { useEffect, useRef } from 'react';
import { CORPORATIVO_BROWSER_EVENT } from './dataRealtime';
import type { CorporativoInvalidadoEvent } from './realtimeEventTypes';

/** Ejecuta onInvalidado cuando cambia algun scope pedido (o cualquiera si no se indica). */
export function useCorporativoRealtime(
  onInvalidado: (evento: CorporativoInvalidadoEvent) => void | Promise<void>,
  scopes: string[] = [],
): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  const scopesKey = scopes.join('|');

  useEffect(() => {
    const interesados = scopesKey ? scopesKey.split('|') : [];
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: CorporativoInvalidadoEvent | null = null;

    const listener = (event: Event): void => {
      const incoming = (event as CustomEvent<CorporativoInvalidadoEvent>).detail;
      if (interesados.length && !incoming.scopes.some((scope) => interesados.includes(scope))) return;
      pending = pending
        ? { ...incoming, scopes: [...new Set([...pending.scopes, ...incoming.scopes])] }
        : incoming;
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const next = pending;
        pending = null;
        if (next) void Promise.resolve(handlerRef.current(next)).catch(() => undefined);
      }, 300);
    };

    window.addEventListener(CORPORATIVO_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(CORPORATIVO_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, [scopesKey]);
}
