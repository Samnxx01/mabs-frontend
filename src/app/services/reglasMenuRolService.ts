import { apiFetch } from './api';

const BASE = '/api/seguridad/reglas-menu-rol';

export interface OpcionMenuRol {
  ruta: string;
  etiqueta: string;
  oculta: boolean;
}

export interface ReglasMenuRol {
  rolCorporativoId: string;
  rol: string;
  parametrizado: boolean;
  opciones: OpcionMenuRol[];
}

interface Respuesta {
  ok: boolean;
  msg?: string;
  data: ReglasMenuRol;
}

const leer = (res: Respuesta, porDefecto: string): ReglasMenuRol => {
  if (!res?.ok) throw new Error(res?.msg || porDefecto);
  return res.data;
};

/** `GET /api/seguridad/reglas-menu-rol/:rolId`: pantallas del rol y cuáles están ocultas. */
export const getReglasMenuRol = async (rolId: string): Promise<ReglasMenuRol> =>
  leer(
    await apiFetch(`${BASE}/${encodeURIComponent(rolId)}`, { method: 'GET', useAuth: true, logoutOn401: false }),
    'No se pudieron consultar las reglas de menú.',
  );

/** `PUT /api/seguridad/reglas-menu-rol/:rolId`: guarda las rutas ocultas. */
export const guardarReglasMenuRol = async (rolId: string, rutasOcultas: string[]): Promise<ReglasMenuRol> =>
  leer(
    await apiFetch(`${BASE}/${encodeURIComponent(rolId)}`, { method: 'PUT', useAuth: true, body: { rutasOcultas } }),
    'No se pudieron guardar las reglas de menú.',
  );
