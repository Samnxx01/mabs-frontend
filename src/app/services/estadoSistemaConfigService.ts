import { apiFetch } from './api';

const BASE = '/api/seguridad/config-estado-sistema';

export interface TiemposEstadoSistema {
  intervaloMinutos: number;
  inactividadMinutos: number;
}

export interface ConfigEstadoSistema extends TiemposEstadoSistema {
  limites: Record<keyof TiemposEstadoSistema, { minimo: number; maximo: number }>;
  porDefecto: TiemposEstadoSistema;
  actualizadoEl: string | null;
}

interface Respuesta {
  ok: boolean;
  msg?: string;
  data: ConfigEstadoSistema;
}

const leer = (res: Respuesta, porDefecto: string): ConfigEstadoSistema => {
  if (!res?.ok) throw new Error(res?.msg || porDefecto);
  return res.data;
};

/** `GET /api/seguridad/config-estado-sistema`: tiempos vigentes del vigilante. */
export const getConfigEstadoSistema = async (): Promise<ConfigEstadoSistema> =>
  leer(await apiFetch(BASE, { method: 'GET', useAuth: true, logoutOn401: false }), 'No se pudo consultar la parametrización.');

/** `PUT /api/seguridad/config-estado-sistema`: guarda y aplica los tiempos. */
export const guardarConfigEstadoSistema = async (tiempos: TiemposEstadoSistema): Promise<ConfigEstadoSistema> =>
  leer(await apiFetch(BASE, { method: 'PUT', useAuth: true, body: tiempos }), 'No se pudo guardar la parametrización.');
