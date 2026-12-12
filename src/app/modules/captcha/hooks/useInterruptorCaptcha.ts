import { useCallback, useEffect, useState } from 'react';
import { cambiarCaptcha, consultarCaptcha, type EstadoCaptcha } from '../api/captcha.api';
import { publicarCaptchaActivo } from './useCaptchaActivo';
import { CAPTCHA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

/** Estado y acción del interruptor del captcha en parametrización. */
export function useInterruptorCaptcha() {
  const [estado, setEstado] = useState<EstadoCaptcha | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  // 403: el usuario no es DIOS raíz y el interruptor no se le muestra.
  const [sinPermiso, setSinPermiso] = useState(false);

  /** Consulta el estado con promesas, de modo que los setState ocurren dentro de callbacks. */
  const recargar = useCallback(() => consultarCaptcha()
    .then((nuevo) => {
      setEstado(nuevo);
      setError(null);
      setSinPermiso(false);
    })
    .catch((e: unknown) => {
      setSinPermiso((e as { status?: number })?.status === 403);
      setError(e instanceof Error ? e.message : 'No se pudo consultar el captcha.');
    }), []);

  useEffect(() => {
    void recargar();
    const alAvisar = (): void => { void recargar(); };
    window.addEventListener(CAPTCHA_BROWSER_EVENT, alAvisar);
    return () => window.removeEventListener(CAPTCHA_BROWSER_EVENT, alAvisar);
  }, [recargar]);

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

  return { estado, error, guardando, sinPermiso, cambiar };
}
