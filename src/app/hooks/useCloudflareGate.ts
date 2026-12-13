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

  // Al verificarse con una acción pendiente se cierra el modal durante el render y el efecto ejecuta la acción una vez.
  const [verificaciones, setVerificaciones] = useState(0);
  if (pendiente && captcha.ready) {
    setPendiente(false);
    setAbierto(false);
    setVerificaciones((n) => n + 1);
  }
  useEffect(() => {
    if (verificaciones) void accionRef.current();
  }, [verificaciones]);

  const onOpenChange = useCallback((value: boolean) => {
    setAbierto(value);
    if (!value) setPendiente(false);
  }, []);

  return { abierto, onOpenChange, solicitar };
}
