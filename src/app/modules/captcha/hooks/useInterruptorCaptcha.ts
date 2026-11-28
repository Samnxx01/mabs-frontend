import { useCallback, useEffect, useState } from 'react';
import { cambiarCaptcha, consultarCaptcha, type EstadoCaptcha } from '../api/captcha.api';
import { publicarCaptchaActivo } from './useCaptchaActivo';

/** Estado y acción del interruptor del captcha en parametrización. */
export function useInterruptorCaptcha() {
  const [estado, setEstado] = useState<EstadoCaptcha | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const recargar = useCallback(async () => {
    try {
      setEstado(await consultarCaptcha());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo consultar el captcha.');
    }
  }, []);

  useEffect(() => { void recargar(); }, [recargar]);

  const cambiar = useCallback(async (activo: boolean) => {
    setGuardando(true);
    try {
      const nuevo = await cambiarCaptcha(activo);
      setEstado(nuevo);
      publicarCaptchaActivo(nuevo.activo);
    } finally {
      setGuardando(false);
    }
  }, []);

  return { estado, error, guardando, cambiar };
}
