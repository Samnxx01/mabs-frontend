import { apiFetch, apiFetchPublic } from './api';

export type CatalogoValor = {
  iud?: string;
  _id?: string;
  grupo: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden?: number;
  estado: boolean;
  esSistema?: boolean;
};

export type CatalogoValorDraft = {
  grupo: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden?: number;
};

const BASE = '/api/catalogos/valores';

const catalogoValorService = {
  /** Público: opciones activas de un grupo para formularios. */
  async listarActivos(grupo: string): Promise<CatalogoValor[]> {
    const r = await apiFetchPublic(`${BASE}/activos/${encodeURIComponent(grupo)}`, { method: 'GET' });
    return (r?.data as CatalogoValor[]) || [];
  },

  async listarGrupos(): Promise<string[]> {
    const r = await apiFetch(`${BASE}/admin/grupos`, { method: 'GET' });
    return (r?.data as string[]) || [];
  },

  async listarAdmin(grupo: string): Promise<CatalogoValor[]> {
    const r = await apiFetch(`${BASE}/admin/${encodeURIComponent(grupo)}`, { method: 'GET' });
    return (r?.data as CatalogoValor[]) || [];
  },

  async crear(draft: CatalogoValorDraft): Promise<CatalogoValor> {
    const r = await apiFetch(`${BASE}/admin`, { method: 'POST', body: draft });
    return r?.data as CatalogoValor;
  },

  async actualizar(
    id: string,
    cambios: Partial<Pick<CatalogoValor, 'nombre' | 'descripcion' | 'orden' | 'estado'>>,
  ): Promise<CatalogoValor> {
    const r = await apiFetch(`${BASE}/admin/${encodeURIComponent(id)}`, { method: 'PUT', body: cambios });
    return r?.data as CatalogoValor;
  },
};

export default catalogoValorService;
