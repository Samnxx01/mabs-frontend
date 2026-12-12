/** Tipos de acceso de las rutas (público/privado) y catálogo de acciones HTTP. */
import { apiFetch, apiFetchPublic, resolveSeguridadRutasFetchOptions } from '../api';
import { resolveEntityPublicId, type EntityRef } from '../../utils/entityPublicId';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import type { AccessTypeResponse, AccessTypesResponse, AccionesResponse, AccionOption } from './rutasApiTipos';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Normaliza las distintas formas de respuesta del catálogo de acciones y descarta filas sin id. */
const normalizeAccionesRows = (payload: unknown): AccionOption[] => {
  const data = leerProp(payload, 'data');
  const acciones = leerProp(payload, 'acciones');
  const source: unknown[] = Array.isArray(payload)
    ? payload
    : Array.isArray(data)
      ? data
      : Array.isArray(acciones)
        ? acciones
        : [];

  return source
    .map((row: unknown) => {
      const id = resolveEntityPublicId(row as EntityRef) || String(leerProp(row, '_id') || leerProp(row, 'iud') || leerProp(row, 'id') || '').trim();
      return {
        _id: id,
        iud: id || undefined,
        method: String(leerProp(row, 'method') || '').trim().toUpperCase(),
        etiquetas: String(leerProp(row, 'etiquetas') || leerProp(row, 'label') || '').trim(),
        path: String(leerProp(row, 'path') || '').trim() || undefined,
        estadoAccion: leerProp(row, 'estadoAccion') !== false && leerProp(row, 'estado') !== false,
      };
    })
    .filter((row: AccionOption) => Boolean(row._id));
};

/** Tipos de acceso configurados. */
export const getAccessTypes = async (): Promise<AccessTypesResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/listarTiposRutas/admin`, { method: 'GET', ...resolveSeguridadRutasFetchOptions() });
  return response;
};

/** Une las acciones del marco afiliado y de rutas; solo si no hay ninguna usa el catálogo público. */
export const getAccionesCatalogo = async (): Promise<AccionesResponse> => {
  const sources: AccionOption[][] = [];

  try {
    const marcoCat = await apiFetch(`${API_BASE_URL}/config/marco-permisos-afiliado/catalogo`, {
      method: 'GET',
      useAuth: true,
    });
    const fromMarco = normalizeAccionesRows(marcoCat);
    if (fromMarco.length) sources.push(fromMarco);
  } catch {
    // Siguiente fuente
  }

  try {
    const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/acciones`, { method: 'GET', ...resolveSeguridadRutasFetchOptions() });
    const rows = normalizeAccionesRows(response);
    if (rows.length) sources.push(rows);
  } catch {
    // Fallback público
  }

  if (!sources.length) {
    try {
      const fallback = await apiFetchPublic(
        `${API_BASE_URL}/config/parametrizacion/widget/branding/acciones/publico`,
        { method: 'GET' }
      );
      const rowsFallback = normalizeAccionesRows(fallback);
      if (rowsFallback.length) sources.push(rowsFallback);
    } catch {
      // sin catálogo
    }
  }

  const merged = new Map<string, AccionOption>();
  for (const list of sources) {
    for (const row of list) {
      if (row._id) merged.set(row._id, row);
    }
  }
  const data = [...merged.values()];

  return {
    success: data.length > 0,
    message:
      data.length > 0
        ? 'Acciones cargadas'
        : 'No hay acciones HTTP activas. Revise la colección acciones o Gestión de rutas.',
    total: data.length,
    data,
  };
};

/** Alta, edición y desactivación de tipos de acceso. */
export const createAccessType = async (payload: { accessType: string; layout: string }): Promise<AccessTypeResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/parametrizacion/permisos`, {
    method: 'POST',
    body: payload,
  });
  return response;
};

export const updateAccessType = async (id: string, payload: { accessType: string; layout: string }): Promise<AccessTypeResponse> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/parametrizacion/permisos/${id}`, {
    method: 'PUT',
    body: payload,
  });
  return response;
};

export const deactivateAccessType = async (id: string): Promise<{ success?: boolean; message?: string; msg?: string }> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/parametrizacion/permisos/${id}`, {
    method: 'DELETE',
  });
  return response;
};
