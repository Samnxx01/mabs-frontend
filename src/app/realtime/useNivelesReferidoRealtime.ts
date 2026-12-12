import { useEffect, useRef } from 'react';
import { NIVELES_REFERIDO_BROWSER_EVENT } from './dataRealtime';
import type { NivelesReferidoInvalidadoEvent } from './realtimeEventTypes';

/** Ejecuta onInvalidado cuando cambian los niveles multinivel o el alcance de un tenant (o cualquiera si no se indican scopes). */
export function useNivelesReferidoRealtime(
  onInvalidado: (evento: NivelesReferidoInvalidadoEvent) => void | Promise<void>,
  scopes: string[] = [],
): void {
  const handlerRef = useRef(onInvalidado);
  useEffect(() => { handlerRef.current = onInvalidado; }); // refleja la última versión sin escribir el ref durante el render
  const scopesKey = scopes.join('|');

  useEffect(() => {
    const interesados = scopesKey ? scopesKey.split('|') : [];
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let pending: NivelesReferidoInvalidadoEvent | null = null;

    const listener = (event: Event): void => {
      const incoming = (event as CustomEvent<NivelesReferidoInvalidadoEvent>).detail;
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

    window.addEventListener(NIVELES_REFERIDO_BROWSER_EVENT, listener);
    return () => {
      window.removeEventListener(NIVELES_REFERIDO_BROWSER_EVENT, listener);
      clearTimeout(timeoutId);
    };
  }, [scopesKey]);
}
