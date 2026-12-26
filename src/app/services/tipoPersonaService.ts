import { apiFetch } from './api';
import { haySesion } from './sesionService';

export type TipoPersonaAdmin = {
  iud?: string;
  _id?: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  codigoDian?: string | null;
  estado: boolean;
  creadoEl?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TipoPersonaAdminDraft = {
  codigo: string;
  nombre: string;
  descripcion?: string;
  codigoDian?: string;
  estado?: boolean;
};

export type ListarTiposPersonaAdminParams = {
  q?: string;
  estado?: string;
  limit?: number;
};

export type ListarTiposPersonaAdminResultado = {
  data: TipoPersonaAdmin[];
  total: number;
};

const tipoPersonaService = {
  /**
   * Tipos de persona activos. Envía la sesión cuando existe, porque la vista que consume la API puede estar
   * parametrizada como privada; sin sesión la consulta sigue siendo anónima. Un 401 no cierra la sesión.
   */
  async listarActivos(): Promise<TipoPersonaAdmin[]> {
    const response = await apiFetch('/api/catalogos/tipos-persona/activos', {
      method: 'GET', useAuth: haySesion(), logoutOn401: false,
    });
    return (response?.data as TipoPersonaAdmin[]) || [];
  },

  async listarAdmin({ q, estado, limit }: ListarTiposPersonaAdminParams): Promise<ListarTiposPersonaAdminResultado> {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (estado) params.set('estado', estado);
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    const response = await apiFetch(`/api/catalogos/tipos-persona/admin${qs ? `?${qs}` : ''}`, { method: 'GET' });
    return {
      data: (response?.data as TipoPersonaAdmin[]) || [],
      total: Number(response?.total || 0),
    };
  },

  async crear(draft: TipoPersonaAdminDraft): Promise<TipoPersonaAdmin> {
    const response = await apiFetch('/api/catalogos/tipos-persona/admin', { method: 'POST', body: draft });
    return response?.data as TipoPersonaAdmin;
  },

  async actualizar(id: string, draft: Partial<TipoPersonaAdminDraft>): Promise<TipoPersonaAdmin> {
    const response = await apiFetch(`/api/catalogos/tipos-persona/admin/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: draft,
    });
    return response?.data as TipoPersonaAdmin;
  },

  async cambiarEstado(id: string, nuevoEstado: boolean): Promise<TipoPersonaAdmin> {
    const response = await apiFetch(`/api/catalogos/tipos-persona/admin/${encodeURIComponent(id)}/estado`, {
      method: 'PATCH',
      body: { estado: nuevoEstado },
    });
    return response?.data as TipoPersonaAdmin;
  },
};

export default tipoPersonaService;
