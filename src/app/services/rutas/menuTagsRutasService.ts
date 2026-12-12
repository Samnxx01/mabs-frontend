/** Menú-tags: accesos del menú de usuario asociados a rutas. */
import { apiFetch } from '../api';
import { fetchResolvedMenuTags, ofuscarMenuTipo } from '../menuTagsRequest';
import type {
  CreateRouteMenuTagDto,
  RouteMenuTagResponse,
  RouteMenuTagsResponse,
  UpdateRouteMenuTagDto,
} from './rutasApiTipos';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Lista los menú-tags administrables, filtrables por menú y estado. */
export const getRouteMenuTags = async (params?: {
  menuTipo?: string;
  soloActivos?: boolean;
}): Promise<RouteMenuTagsResponse> => {
  const search = new URLSearchParams();
  if (params?.menuTipo) search.set('menuTipo', ofuscarMenuTipo(String(params.menuTipo).trim().toUpperCase()));
  if (params?.soloActivos === true) search.set('soloActivos', 'true');
  const query = search.toString();

  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/menu-tags${query ? `?${query}` : ''}`, {
    method: 'GET',
  });
  return response;
};

/** Menú-tags resueltos según el alcance del usuario en sesión. */
export const resolveCurrentRouteMenuTags = async (params?: {
  menuTipo?: string;
}): Promise<RouteMenuTagsResponse> => {
  const response = await fetchResolvedMenuTags(params?.menuTipo || 'USER_DROPDOWN');
  return response;
};

/** Alta, edición y baja de menú-tags. */
export const createRouteMenuTag = async (payload: CreateRouteMenuTagDto): Promise<RouteMenuTagResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/menu-tags`, {
    method: 'POST',
    body: payload,
  });
  return response;
};

export const updateRouteMenuTag = async (id: string, payload: UpdateRouteMenuTagDto): Promise<RouteMenuTagResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/menu-tags/${id}`, {
    method: 'PUT',
    body: payload,
  });
  return response;
};

export const deleteRouteMenuTag = async (id: string): Promise<{ success: boolean; message?: string }> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/menu-tags/${id}`, {
    method: 'DELETE',
  });
  return response;
};
