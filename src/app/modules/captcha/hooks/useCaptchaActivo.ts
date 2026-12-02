import { useEffect, useState } from 'react';
import { consultarCaptchaPublico } from '../api/captcha.api';
import { CAPTCHA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

export const CAPTCHA_CAMBIADO_EVENT = 'mabs:captcha-cambiado';
const VIGENCIA_MS = 30_000;

let cache: { activo: boolean; en: number } | null = null;
let enCurso: Promise<boolean> | null = null;

/** Guarda el estado recién cambiado y avisa a los formularios abiertos. */
export function publicarCaptchaActivo(activo: boolean): void {
  cache = { activo, en: Date.now() };
  window.dispatchEvent(new CustomEvent<boolean>(CAPTCHA_CAMBIADO_EVENT, { detail: activo }));
}

const leer = (): Promise<boolean> => {
  if (cache && Date.now() - cache.en < VIGENCIA_MS) return Promise.resolve(cache.activo);
  enCurso ??= consultarCaptchaPublico()
    .then((activo) => { cache = { activo, en: Date.now() }; return activo; })
    // Si no se puede consultar, se sigue exigiendo: nunca se apaga por un fallo de red.
    .catch(() => true)
    .finally(() => { enCurso = null; });
  return enCurso;
};

/** Indica si el captcha está encendido en el servidor. Mientras carga se considera encendido. */
export function useCaptchaActivo(): boolean {
  const [activo, setActivo] = useState(cache?.activo ?? true);
  useEffect(() => {
    let montado = true;
    void leer().then((valor) => { if (montado) setActivo(valor); });
    const alCambiar = (evento: Event): void => setActivo((evento as CustomEvent<boolean>).detail !== false);
    // Aviso por socket (cambio hecho en otra sesión): se descarta la caché y se vuelve a consultar.
    const alAvisar = (): void => { cache = null; void leer().then((valor) => { if (montado) setActivo(valor); }); };
    window.addEventListener(CAPTCHA_CAMBIADO_EVENT, alCambiar);
    window.addEventListener(CAPTCHA_BROWSER_EVENT, alAvisar);
    return () => {
      montado = false;
      window.removeEventListener(CAPTCHA_CAMBIADO_EVENT, alCambiar);
      window.removeEventListener(CAPTCHA_BROWSER_EVENT, alAvisar);
    };
  }, []);
  return activo;
}
