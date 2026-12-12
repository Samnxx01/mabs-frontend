/** Tipos de nodo de las rutas, sus códigos parametrizados y la migración de rutas existentes. */
import { apiFetch, resolveSeguridadRutasFetchOptions } from '../api';
import type {
  AplicarCodigoTipoNodoResponse,
  CatalogoCodigoItem,
  CodigoNodoItem,
  MigracionTipoNodoResult,
  PerfilCorporativoItem,
  TipoNodoResponse,
  TiposNodoOpcionesResponse,
  TiposNodoResponse,
} from './rutasApiTipos';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Tipos de nodo existentes y opciones válidas para un nivel (`order`). */
export const getTiposNodoRuta = async (): Promise<TiposNodoResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo`, { method: 'GET', ...resolveSeguridadRutasFetchOptions() });
  return response;
};

export const getTiposNodoRutaOpciones = async (order: number): Promise<TiposNodoOpcionesResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/opciones?order=${order}`, { method: 'GET', ...resolveSeguridadRutasFetchOptions() });
  return response;
};

/** Aplica un código de tipo de nodo a un perfil o tenant corporativo. */
export const applyTipoNodoCodigo = async (payload: { codigo: string; tenantCorporativoId?: string | null; perfilCorporativoId?: string | null }): Promise<AplicarCodigoTipoNodoResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/codigos/aplicar`, {
    method: 'POST',
    body: payload,
  });
  return response;
};

/** Perfiles corporativos disponibles para asignar códigos. */
export const getPerfilesCorporativosParaCodigo = async (): Promise<{ success: boolean; data: PerfilCorporativoItem[] }> => {
  return await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/codigos/perfiles-corporativos`, {
    method: 'GET',
  });
};

/** Códigos de tipo de nodo ya aplicados. */
export const getTiposNodoCodigos = async (): Promise<{ success: boolean; total: number; data: CodigoNodoItem[] }> => {
  return await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/codigos`, {
    method: 'GET',
  });
};

/** Catálogo de códigos: consulta, alta y baja. */
export const getCatalogoCodigos = async (tipoNodoRutaId?: string): Promise<{ success: boolean; total: number; data: CatalogoCodigoItem[] }> => {
  const query = tipoNodoRutaId ? `?tipoNodoRutaId=${tipoNodoRutaId}` : '';
  return await apiFetch(`${API_BASE_URL}/seguridad/rutas/catalogo-codigo${query}`, {
    method: 'GET',
  });
};

export const createCatalogoCodigo = async (payload: { codigo: string; tipoNodoRutaId?: string | null }): Promise<{ success: boolean; created: boolean; reused: boolean; data: CatalogoCodigoItem }> => {
  return await apiFetch(`${API_BASE_URL}/seguridad/rutas/catalogo-codigo`, {
    method: 'POST',
    body: payload,
  });
};

export const deleteCatalogoCodigo = async (id: string): Promise<{ success: boolean; accion: string }> => {
  return await apiFetch(`${API_BASE_URL}/seguridad/rutas/catalogo-codigo/${id}`, {
    method: 'DELETE',
  });
};

/** Corrige el tipo de nodo de las rutas existentes. */
export const migrarTipoNodoRutas = async (): Promise<MigracionTipoNodoResult> => {
  return await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/migrar`, {
    method: 'POST',
  });
};

/** Alta, edición y baja de tipos de nodo. */
export const createTipoNodoRuta = async (payload: {
  codigo: string;
  codigoCatalogoId?: string;
  nombre: string;
  descripcion?: string;
  order?: number;
  estado?: boolean;
}): Promise<TipoNodoResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo`, {
    method: 'POST',
    body: payload,
  });
  return response;
};

export const updateTipoNodoRuta = async (id: string, payload: {
  codigo?: string;
  codigoCatalogoId?: string | null;
  nombre?: string;
  descripcion?: string;
  order?: number;
  estado?: boolean;
}): Promise<TipoNodoResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/${id}`, {
    method: 'PUT',
    body: payload,
  });
  return response;
};

export const deleteTipoNodoRuta = async (id: string): Promise<{ success: boolean; message: string }> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/tipos-nodo/${id}`, {
    method: 'DELETE',
  });
  return response;
};
