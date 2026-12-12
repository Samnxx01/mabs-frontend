import { useCallback, useEffect, useRef, useState } from 'react';
import type { TurnstileGate } from '@/app/hooks/useTurnstile';

/**
 * Conecta la verificación Cloudflare con una acción protegida (pagar).
 * - Con verificación vigente (`captcha.ready`) ejecuta la acción de inmediato.
 * - Sin ella abre el modal; cuando Cloudflare confirma, lo cierra y retoma la acción una sola vez.
 * - Si el usuario cierra el modal sin verificar, la acción pendiente se descarta.
 * El token de Turnstile es de un solo uso: cada acción vuelve a pedirlo (los hooks de pago ya llaman `captcha.reset()`).
 */
export function useCloudflareGate(captcha: Pick<TurnstileGate, 'ready'>, accion: () => void | Promise<void>) {
  const [abierto, setAbierto] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  // Siempre la versión más reciente de la acción: al verificarse, su cierre ya ve `captcha.ready === true`.
  const accionRef = useRef(accion);
  useEffect(() => { accionRef.current = accion; }); // Última versión, guardada en un efecto y no durante el render.

  const solicitar = useCallback(() => {
    if (captcha.ready) { void accionRef.current(); return; }
    setPendiente(true);
    setAbierto(true);
  }, [captcha.ready]);

  useEffect(() => {
    if (!pendiente || !captcha.ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Al verificarse el captcha se cierra el modal y se ejecuta la acción pendiente; es una reacción a un cambio externo (captcha.ready) que además dispara un efecto secundario.
    setPendiente(false);
    setAbierto(false);
    void accionRef.current();
  }, [pendiente, captcha.ready]);

  const onOpenChange = useCallback((value: boolean) => {
    setAbierto(value);
    if (!value) setPendiente(false);
  }, []);

  return { abierto, onOpenChange, solicitar };
}
