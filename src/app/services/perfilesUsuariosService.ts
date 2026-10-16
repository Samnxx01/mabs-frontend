import { apiFetch } from './api';

export type TipoPerfil = 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CLIENTE';

export type PerfilUsuarioFila = {
  tipo: TipoPerfil;
  iud: string;
  usuario: { iud: string; correo: string | null; activo: boolean } | null;
  nombre: string;
  apellido: string;
  documento: string;
  telefono: string;
  direccion: string;
  rh: string;
  fechaNacimiento: string | null;
  activo: boolean;
  editable: string[];
  puedeDesactivar: boolean;
  creadoEl: string | null;
};

export type PerfilesAgrupados = Record<TipoPerfil, PerfilUsuarioFila[]>;

const ALIAS: Record<TipoPerfil, string> = { SUPER_ADMIN: 'sa', TENANT_GLOBAL: 'tg', CLIENTE: 'cliente' };
const URL_BASE = '/api/seguridad/perfiles-usuarios';

export const perfilesUsuariosService = {
  async listar(): Promise<PerfilesAgrupados> {
    const resp = await apiFetch(URL_BASE, { method: 'GET' });
    return resp?.data as PerfilesAgrupados;
  },

  async actualizar(tipo: TipoPerfil, id: string, campos: Record<string, string>): Promise<PerfilUsuarioFila> {
    const resp = await apiFetch(`${URL_BASE}/${ALIAS[tipo]}/${encodeURIComponent(id)}`, { method: 'PUT', body: campos });
    return resp?.data as PerfilUsuarioFila;
  },

  async cambiarEstado(tipo: TipoPerfil, id: string, estado: boolean): Promise<PerfilUsuarioFila> {
    const resp = await apiFetch(`${URL_BASE}/${ALIAS[tipo]}/${encodeURIComponent(id)}/estado`, { method: 'PUT', body: { estado } });
    return resp?.data as PerfilUsuarioFila;
  },
};
