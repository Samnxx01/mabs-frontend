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
  puedeEditar: boolean;
  puedeEliminar: boolean;
  motivoEliminar?: string;
  creadoEl: string | null;
};

export type PerfilesAgrupados = Record<TipoPerfil, PerfilUsuarioFila[]> & { puedeParametrizarEliminacion?: boolean };

export type TenantEliminacion = { id: string; tipo: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'; codigo: string; nombre: string };
export type RolEliminacion = { id: string; fuente: 'roles' | 'rolesGlobales' | 'rolesCorporativos'; nombre: string; habilitado: boolean; bloqueado: boolean };

const ALIAS: Record<TipoPerfil, string> = { SUPER_ADMIN: 'sa', TENANT_GLOBAL: 'tg', CLIENTE: 'cliente' };
const URL_BASE = '/api/seguridad/perfiles-usuarios';

export const perfilesUsuariosService = {
  async tenantsEliminacion(): Promise<TenantEliminacion[]> {
    const resp = await apiFetch(`${URL_BASE}/parametrizacion-eliminacion`);
    return resp.data;
  },
  async rolesEliminacion(tenant: TenantEliminacion): Promise<RolEliminacion[]> {
    const resp = await apiFetch(`${URL_BASE}/parametrizacion-eliminacion/${tenant.tipo}/${encodeURIComponent(tenant.id)}`);
    return resp.data.roles;
  },
  async guardarEliminacion(tenant: TenantEliminacion, seleccionados: Array<Pick<RolEliminacion, 'id' | 'fuente'>>): Promise<RolEliminacion[]> {
    const resp = await apiFetch(`${URL_BASE}/parametrizacion-eliminacion/${tenant.tipo}/${encodeURIComponent(tenant.id)}`, {
      method: 'PUT', body: { seleccionados },
    });
    return resp.data.roles;
  },
  async eliminar(tipo: TipoPerfil, id: string): Promise<void> {
    await apiFetch(`${URL_BASE}/${ALIAS[tipo]}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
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
