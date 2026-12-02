import { apiFetch } from '@/app/services/api';

const BASE = '/api/seguridad/captcha';

export interface EstadoCaptcha {
  activo: boolean;
  /** `false` si el backend no tiene la clave secreta: aunque esté activo, no verifica. */
  configurado: boolean;
}

interface RespuestaApi<T> { ok?: boolean; msg?: string; data?: T }

/** Estado público (sin sesión): solo si el captcha está encendido. */
export const consultarCaptchaPublico = async (): Promise<boolean> => {
  const res: RespuestaApi<{ activo: boolean }> = await apiFetch(`${BASE}/publico`, { method: 'GET', useAuth: false });
  return res?.data?.activo !== false;
};

/** Estado para parametrización; falla si el usuario no tiene alcance. */
export const consultarCaptcha = async (): Promise<EstadoCaptcha> => {
  const res: RespuestaApi<EstadoCaptcha> = await apiFetch(BASE, { method: 'GET', useAuth: true });
  if (!res?.ok || !res.data) throw new Error(res?.msg || 'No se pudo consultar el captcha.');
  return res.data;
};

/** Enciende o apaga el captcha. */
export const cambiarCaptcha = async (activo: boolean): Promise<EstadoCaptcha> => {
  const res: RespuestaApi<EstadoCaptcha> = await apiFetch(`${BASE}/estado`, { method: 'PATCH', useAuth: true, body: { activo } });
  if (!res?.ok || !res.data) throw new Error(res?.msg || 'No se pudo cambiar el captcha.');
  return res.data;
};
