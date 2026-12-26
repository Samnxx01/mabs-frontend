/** Administración de rutas de seguridad: listado, detalle, vista previa, alta, edición, estado y baja. */
import { apiFetch, getHybridSpaFrontendPath } from '../api';
import { getAuthToken } from '@/app/services/sesionService';
import { normalizeMongoIdList, normalizeMongoIdOrNull } from '../../utils/normalizeMongoId';
import { fetchAllSecurityRoutes } from './catalogoSeguridad';
import type {
  CreateRouteDto,
  FormulariosOpcionesResponse,
  PreviewRouteResponse,
  RouteResponse,
  RoutesResponse,
  UpdateRouteDto,
} from './rutasApiTipos';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/**
 * Get all routes from the system
 */
export const getAllRoutes = async (): Promise<RoutesResponse> => {
  const hasToken = Boolean(typeof localStorage !== 'undefined' && getAuthToken());
  const hybridSpa = Boolean(getHybridSpaFrontendPath());
  const response = await fetchAllSecurityRoutes(hasToken || hybridSpa);
  if (response) return response as RoutesResponse;
  return {
    success: false,
    message: 'No se pudo cargar el listado de rutas',
    total: 0,
    data: [],
  };
};

export const previewRoute = async (id: string): Promise<PreviewRouteResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/preview/${encodeURIComponent(String(id || '').trim())}`, {
    method: 'GET',
  });
  return response;
};

/** Detalle completo de una ruta (tipos de nodo, accessType y acciones poblados). */
export const getRouteById = async (id: string): Promise<RouteResponse> => {
  const normalizedId = normalizeMongoIdOrNull(id) ?? String(id || '').trim();
  const routeId = encodeURIComponent(normalizedId);
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/listar/especifico/${routeId}`, {
    method: 'GET',
  });
  return response;
};

// Crear una nueva ruta
export const createRoute = async (routeData: CreateRouteDto): Promise<RouteResponse> => {
  const normalizedAccessType = normalizeMongoIdList(routeData.accessType);
  const normalizedAcciones = normalizeMongoIdList(routeData.acciones);
  const hasAccessType = normalizedAccessType.length > 0;
  // Se apartan del resto: un arreglo vacío (suite o módulo) no debe viajar, el backend lo rechaza.
  const { accessType: _accessType, acciones: _acciones, ...datos } = routeData;

  const payload = {
    ...datos,
    tipoNodoId: normalizeMongoIdOrNull(routeData.tipoNodoId) ?? routeData.tipoNodoId,
    padreId: routeData.padreId != null ? normalizeMongoIdOrNull(routeData.padreId) : routeData.padreId,
    heredaDeRuta: routeData.heredaDeRuta != null ? normalizeMongoIdOrNull(routeData.heredaDeRuta) : routeData.heredaDeRuta,
    allowedRoles: normalizeMongoIdList(routeData.allowedRoles),
    icon: routeData.icon || 'fa-solid fa-route',
    isActive: routeData.isActive !== undefined ? routeData.isActive : true,
    ...(hasAccessType ? { accessType: normalizedAccessType.length === 1 ? normalizedAccessType[0] : normalizedAccessType } : {}),
    ...(normalizedAcciones.length > 0 ? { acciones: normalizedAcciones } : {}),
  };
  
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/permisos`, {
    method: 'POST',
    body: payload,
  });
  return response;
};

// Actualizar una ruta
export const updateRoute = async (id: string, routeData: UpdateRouteDto): Promise<RouteResponse> => {
  const normalizedAccessType = normalizeMongoIdList(routeData.accessType);
  const normalizedAcciones = normalizeMongoIdList(routeData.acciones);

  const payload: UpdateRouteDto = {
    ...routeData,
    ...(routeData.tipoNodoId != null
      ? { tipoNodoId: normalizeMongoIdOrNull(routeData.tipoNodoId) ?? routeData.tipoNodoId }
      : {}),
    ...(routeData.padreId !== undefined
      ? { padreId: routeData.padreId != null ? normalizeMongoIdOrNull(routeData.padreId) : routeData.padreId }
      : {}),
    ...(routeData.heredaDeRuta !== undefined
      ? { heredaDeRuta: routeData.heredaDeRuta != null ? normalizeMongoIdOrNull(routeData.heredaDeRuta) : routeData.heredaDeRuta }
      : {}),
    ...(routeData.allowedRoles !== undefined
      ? { allowedRoles: normalizeMongoIdList(routeData.allowedRoles) }
      : {}),
    ...(routeData.accessType !== undefined
      ? {
          accessType: normalizedAccessType.length === 0
            ? []
            : normalizedAccessType.length === 1
              ? normalizedAccessType[0]
              : normalizedAccessType,
        }
      : {}),
    ...(routeData.acciones !== undefined ? { acciones: normalizedAcciones } : {}),
  };

  const response = await apiFetch(
    `${API_BASE_URL}/seguridad/rutas/modificar/${encodeURIComponent(String(id || '').trim())}`,
    {
    method: 'PUT',
    body: payload,
    }
  );
  return response;
};

/** Opciones de tenants y usuarios para asignar formularios a una ruta. */
export const getFormulariosOpciones = async (): Promise<FormulariosOpcionesResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/formularios/opciones`, {
    method: 'GET',
  });
  return response;
};

// Eliminar una ruta
export const deleteRoute = async (
  id: string,
  payload?: { accion?: 'ELIMINAR' | 'DESACTIVAR' }
): Promise<{ success: boolean; message: string }> => {
  const response = await apiFetch(
    `${API_BASE_URL}/seguridad/rutas/inactivo/sistema/${encodeURIComponent(String(id || '').trim())}`,
    {
    method: 'DELETE',
    body: payload,
    }
  );
  return response;
};

// Cambiar estado de una ruta
export const toggleRouteStatus = async (id: string, estado: boolean): Promise<RouteResponse> => {
  const response = await apiFetch(
    `${API_BASE_URL}/seguridad/rutas/modificar/estados/${encodeURIComponent(String(id || '').trim())}`,
    {
    method: 'PUT',
    body: { isActive: estado },
    }
  );
  return response;
};
