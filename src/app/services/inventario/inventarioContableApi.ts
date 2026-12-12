/**
 * Cierre de periodo, ledger, comprobantes contables, asientos y visor contable.
 */

import { apiFetch } from '../api';
import type {
  AsientosPage,
  CrearComprobanteContablePayload,
  FiltroPeriodoContable,
  InventarioComprobanteContable,
  InventarioComprobantesContablesPage,
  InventoryLedgerMovement,
  LedgerByInvoiceResponse,
  SiguienteNumeroComprobantePreview,
  VisorContable,
  VisorContableParametros,
  VistaAsientos,
} from './inventarioContableTipos';
import { buildQuery } from './inventarioApiComun';

/** Operaciones contables de inventario. */
export const inventarioContableApi = {
  /**
   * POST /api/inventario/periodos/cerrar
   * Parámetros: periodo YYYY-MM. Respuesta: periodosCerrados (arreglo).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: presentation/pages/admin/components/hooks/useConfigFicales.ts y hooks/useInventario.ts (vía props).
   */
  async cerrarPeriodo(periodo: string): Promise<string[]> {
    const resp = await apiFetch('/api/inventario/periodos/cerrar', {
      method: 'POST',
      body: { periodo },
    });
    return (resp?.periodosCerrados ?? []) as string[];
  },

  /**
   * GET /api/inventario/ledger/by-invoice/{invoiceId}
   * Parámetros: invoiceId. Respuesta: data (movimientos y documento).
   * Errores: propaga 400, 401, 403, 500 y red; sin caché.
   * Lo usan: hooks/inventario/useConciliacionLedger.ts.
   */
  async obtenerLedgerPorInvoice(invoiceId: string): Promise<LedgerByInvoiceResponse> {
    const resp = await apiFetch(`/api/inventario/ledger/by-invoice/${encodeURIComponent(invoiceId)}`, { method: 'GET' });
    return resp?.data as LedgerByInvoiceResponse;
  },

  async listarComprobantesContables(
    params: { page?: number; limit?: number; q?: string; anio?: number; mes?: number } = {},
  ): Promise<InventarioComprobantesContablesPage> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables${buildQuery(params)}`,
      { method: 'GET' },
    );
    return {
      data: Array.isArray(resp?.data) ? resp.data as InventarioComprobanteContable[] : [],
      total: Number(resp?.total || 0),
      page: Number(resp?.page || params.page || 1),
      limit: Number(resp?.limit || params.limit || 20),
    };
  },

  /** Asientos del periodo (año y mes en hora Colombia) para el visualizador contable. */
  /** GET /api/inventario/config/visor-contable. Lo usa: hooks/useVisorContable.ts. */
  async obtenerVisorContable(): Promise<VisorContable> {
    const resp = await apiFetch('/api/inventario/config/visor-contable', { method: 'GET' });
    return resp?.data as VisorContable;
  },

  /** PUT /api/inventario/config/visor-contable. Propaga 400, 401, 403 y 409. Lo usa: hooks/useVisorContable.ts. */
  async guardarVisorContable(parametros: VisorContableParametros): Promise<VisorContable> {
    const resp = await apiFetch('/api/inventario/config/visor-contable', { method: 'PUT', body: parametros });
    return resp?.data as VisorContable;
  },

  async listarAsientosContables(
    params: { vista: VistaAsientos; page?: number; limit?: number; q?: string } & FiltroPeriodoContable,
  ): Promise<AsientosPage> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables${buildQuery({ ...params })}`,
      { method: 'GET' },
    );
    return {
      data: Array.isArray(resp?.data) ? resp.data as AsientosPage['data'] : [],
      total: Number(resp?.total || 0),
      page: Number(resp?.page || params.page || 1),
      limit: Number(resp?.limit || params.limit || 50),
      resumen: (resp?.resumen || { totalAsientos: 0 }) as AsientosPage['resumen'],
      pendientes: Array.isArray(resp?.pendientes) ? resp.pendientes as AsientosPage['pendientes'] : [],
    };
  },

  async previewSiguienteNumeroComprobante(codigo: string): Promise<SiguienteNumeroComprobantePreview> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables/siguiente-numero${buildQuery({ codigo })}`,
      { method: 'GET' }
    );
    return resp?.data as SiguienteNumeroComprobantePreview;
  },

  async crearComprobanteContable(payload: CrearComprobanteContablePayload): Promise<InventoryLedgerMovement> {
    const resp = await apiFetch('/api/inventario/config/comprobantes-contables', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as InventoryLedgerMovement;
  },
};
