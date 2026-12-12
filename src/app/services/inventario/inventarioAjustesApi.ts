/**
 * Ajustes de inventario: consulta, solicitud, aprobación y rechazo.
 */

import type { AjusteInventario, AjustePayload, EstadoAjuste, InventarioApiResult } from './inventarioCatalogosTipos';
import { apiFetch } from '../api';
import { buildQuery } from './inventarioApiComun';
import type { ApiResponsePayload } from '@/app/utils/apiErrorMessage';

/** Id público del ajuste (`iud` en API; `_id` en respuestas sin enmascarar). */
export const getAjusteInventarioId = (
  ajuste: Pick<AjusteInventario, '_id' | 'iud'> | null | undefined,
): string => String(ajuste?._id || ajuste?.iud || '').trim();

/** Operaciones de ajustes de inventario. */
export const inventarioAjustesApi = {
  /**
   * GET /api/inventario/ajustes
   * Parámetros: estado?, sku?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: NO EXISTE consumidor.
   */
  async listarAjustes(params: { estado?: EstadoAjuste | ''; sku?: string } = {}): Promise<AjusteInventario[]> {
    const resp = await apiFetch(`/api/inventario/ajustes${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as AjusteInventario[];
  },

  /**
   * GET /api/inventario/ajustes
   * Parámetros: estado?, sku?, page, limit. Respuesta: { data, total, pendientes }.
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/inventario/useAjustesPaginados.ts.
   */
  async listarAjustesPaginado(params: { estado?: EstadoAjuste | ''; sku?: string; page: number; limit: number }): Promise<{ data: AjusteInventario[]; total: number; pendientes: number }> {
    const resp = await apiFetch(`/api/inventario/ajustes${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as AjusteInventario[];
    return { data, total: Number(resp?.total ?? data.length), pendientes: Number(resp?.resumen?.pendientes ?? 0) };
  },

  /**
   * POST /api/inventario/ajustes
   * Parámetros: AjustePayload. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async solicitarAjuste(payload: AjustePayload): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch('/api/inventario/ajustes', { method: 'POST', body: payload }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  /**
   * POST /api/inventario/ajustes/{id}/aprobar
   * Parámetros: id. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async aprobarAjuste(id: string): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch(`/api/inventario/ajustes/${id}/aprobar`, { method: 'POST' }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  /**
   * POST /api/inventario/ajustes/{id}/rechazar
   * Parámetros: id y motivoRechazo. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async rechazarAjuste(id: string, motivoRechazo: string): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch(`/api/inventario/ajustes/${id}/rechazar`, {
      method: 'POST',
      body: { motivoRechazo },
    }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },
};
