/** Jerarquía Suite/Módulo/Formulario/SubFormulario basada en countertiponodorutas. */
import { apiFetch, resolveSeguridadRutasFetchOptions } from '../api';
import type { JerarquiaOpcionesCounterResponse, SincronizarJerarquiaCounterResult } from './rutasApiTipos';
import { registrarCacheSesion } from '@/app/services/sesion/cachesSesion';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Opciones jerárquicas desde countertiponodorutas (Suite/Modulo/Formulario/SubFormulario). */
const JERARQUIA_OPCIONES_CACHE_TTL_MS = 45_000;
const _jerarquiaOpcionesCache = new Map<string, { at: number; promise: Promise<JerarquiaOpcionesCounterResponse> }>();

export const getJerarquiaOpcionesFromCounter = async (params: {
  nivelOrder: number | 'all';
  padreRutaSeguridadId?: string | null;
  suiteRutaSeguridadId?: string | null;
  moduloRutaSeguridadId?: string | null;
}): Promise<JerarquiaOpcionesCounterResponse> => {
  const search = new URLSearchParams();
  search.set('nivelOrder', String(params.nivelOrder));
  if (params.padreRutaSeguridadId) {
    search.set('padreRutaSeguridadId', params.padreRutaSeguridadId);
  }
  if (params.suiteRutaSeguridadId) {
    search.set('suiteRutaSeguridadId', params.suiteRutaSeguridadId);
  }
  if (params.moduloRutaSeguridadId) {
    search.set('moduloRutaSeguridadId', params.moduloRutaSeguridadId);
  }
  const cacheKey = search.toString();
  const now = Date.now();
  const cached = _jerarquiaOpcionesCache.get(cacheKey);
  if (cached && now - cached.at < JERARQUIA_OPCIONES_CACHE_TTL_MS) {
    return cached.promise;
  }

  const promise = apiFetch(`${API_BASE_URL}/seguridad/rutas/jerarquia/opciones?${search.toString()}`, { method: 'GET', ...resolveSeguridadRutasFetchOptions() }).catch((err) => {
    if (_jerarquiaOpcionesCache.get(cacheKey)?.promise === promise) {
      _jerarquiaOpcionesCache.delete(cacheKey);
    }
    throw err;
  }) as Promise<JerarquiaOpcionesCounterResponse>;

  _jerarquiaOpcionesCache.set(cacheKey, { at: now, promise });
  return promise;
};

/** Sincroniza countertiponodorutas con rutaseguridads existentes (no borra ni recrea rutas). */
export const sincronizarJerarquiaCounter = async (): Promise<{
  success: boolean;
  message?: string;
  data?: SincronizarJerarquiaCounterResult;
}> => {
  const response = await apiFetch(`${API_BASE_URL}/seguridad/rutas/jerarquia/counter/sincronizar`, {
    method: 'POST',
  });
  return response;
};

/** Alias retrocompatible de sincronizarJerarquiaCounter. */
export const migrarJerarquiaCounter = async (): Promise<{
  success: boolean;
  message?: string;
  data?: SincronizarJerarquiaCounterResult;
}> => sincronizarJerarquiaCounter();

registrarCacheSesion(() => _jerarquiaOpcionesCache.clear());
