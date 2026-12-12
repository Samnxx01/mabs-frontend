/**
 * Stock, kardex, movimientos, traslados, bodegas y comprobantes de entrada.
 */

import type {
  BodegaInventario,
  ComprobanteEntradaAjuste,
  ComprobanteEntradaDetalle,
  DocumentoRelacionado,
  InventarioMovimiento,
  InventarioSaldo,
  MovimientoPayload,
  ProveedorStockOpcion,
  StockActualItem,
} from './inventarioStockTipos';
import { apiFetch } from '../api';
import { buildQuery } from './inventarioApiComun';

const detalleComprobanteEnCurso = new Map<string, Promise<ComprobanteEntradaDetalle>>();

/** Operaciones de stock y bodegas. */
export const inventarioStockApi = {
  /**
   * GET /api/inventario/stock
   * Parámetros: sku y bodega. Respuesta: data (saldo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: NO EXISTE consumidor.
   */
  async obtenerStock(params: { sku: string; bodega: string }): Promise<InventarioSaldo> {
    const resp = await apiFetch(`/api/inventario/stock${buildQuery(params)}`, { method: 'GET' });
    return resp?.data as InventarioSaldo;
  },

  /**
   * GET /api/inventario/kardex
   * Parámetros: sku?, bodega?, page, limit. Respuesta: { data, total }.
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/useInventario.ts.
   */
  async listarKardexPaginado(params: { sku?: string; bodega?: string; page: number; limit: number }): Promise<{ data: InventarioMovimiento[]; total: number }> {
    const resp = await apiFetch(`/api/inventario/kardex${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as InventarioMovimiento[];
    return { data, total: Number(resp?.total ?? data.length) };
  },

  /**
   * GET /api/inventario/kardex
   * Parámetros: sku?, bodega?, limit?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/useInventario.ts.
   */
  async listarKardex(params: { sku?: string; bodega?: string; limit?: number }): Promise<InventarioMovimiento[]> {
    const resp = await apiFetch(`/api/inventario/kardex${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioMovimiento[];
  },

  async exportarKardexExcel(params: { sku?: string; bodega?: string; desde?: string; hasta?: string }): Promise<void> {
    const response = await apiFetch(
      `/api/inventario/reportes/exportar/kardex${buildQuery(params)}`,
      { method: 'GET', responseType: 'raw' },
    ) as Response;
    if (!response.ok) {
      let msg = 'No se pudo exportar el kardex.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const skuLabel = String(params.sku || 'todos').trim().toUpperCase();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kardex-${skuLabel}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * POST /api/inventario/movimientos/entrada
   * Parámetros: MovimientoPayload. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarEntrada(payload: MovimientoPayload): Promise<InventarioMovimiento> {
    const resp = await apiFetch('/api/inventario/movimientos/entrada', { method: 'POST', body: payload });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * POST /api/inventario/movimientos/salida
   * Parámetros: MovimientoPayload. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarSalida(payload: MovimientoPayload): Promise<InventarioMovimiento> {
    const resp = await apiFetch('/api/inventario/movimientos/salida', { method: 'POST', body: payload });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * POST /api/inventario/movimientos/reversion/{id}
   * Parámetros: id y documentoRelacionado?. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: NO EXISTE consumidor.
   */
  async registrarReversion(id: string, documentoRelacionado?: DocumentoRelacionado): Promise<InventarioMovimiento> {
    const resp = await apiFetch(`/api/inventario/movimientos/reversion/${id}`, {
      method: 'POST',
      body: documentoRelacionado ? { documentoRelacionado } : {},
    });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * Endpoint: GET /api/inventario/bodegas
   * Parámetros: ninguno
   * Respuesta: BodegaInventario[] (activas e inactivas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario (carga inicial y evento de socket "bodegas")
   */
  async listarBodegas(): Promise<BodegaInventario[]> {
    const resp = await apiFetch('/api/inventario/bodegas', { method: 'GET' });
    return (resp?.data ?? []) as BodegaInventario[];
  },

  /**
   * Endpoint: POST /api/inventario/bodegas
   * Parámetros: nombre, descripcion, departamentoId, ciudadId, municipiosSubnodo
   * Respuesta: BodegaInventario
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearBodega(payload: {
    nombre: string;
    descripcion?: string;
    departamentoId?: string;
    ciudadId?: string;
    municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
  }): Promise<BodegaInventario> {
    const resp = await apiFetch('/api/inventario/bodegas', { method: 'POST', body: payload });
    return resp?.data as BodegaInventario;
  },

  /**
   * Endpoint: PUT /api/inventario/bodegas/{id}
   * Parámetros: id (ruta) y campos a cambiar
   * Respuesta: BodegaInventario
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async actualizarBodega(
    id: string,
    payload: {
      nombre?: string;
      descripcion?: string;
      departamentoId?: string;
      ciudadId?: string;
      municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
      estado?: boolean;
    }
  ): Promise<BodegaInventario> {
    const resp = await apiFetch(`/api/inventario/bodegas/${id}`, { method: 'PUT', body: payload });
    return resp?.data as BodegaInventario;
  },

  /**
   * Endpoint: DELETE /api/inventario/bodegas/{id}
   * Parámetros: id (ruta, codificado)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarBodega(id: string): Promise<void> {
    await apiFetch(`/api/inventario/bodegas/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  /**
   * GET /api/inventario/ajustes/comprobantes-entrada
   * Parámetros: limit?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/inventario/useComprobantesEntradaAjuste.ts.
   */
  async listarComprobantesEntradaAjustes(limit?: number): Promise<ComprobanteEntradaAjuste[]> {
    const resp = await apiFetch(`/api/inventario/ajustes/comprobantes-entrada${buildQuery({ limit })}`, { method: 'GET' });
    return (resp?.data ?? []) as ComprobanteEntradaAjuste[];
  },

  /**
   * Comprobantes aprobados con kardex confirmado y stock disponible (salidas / traslados).
   * Endpoint: GET /api/inventario/compras/comprobantes-entrada?limit
   * Parámetros: limit? (no envía page)
   * Respuesta: ComprobanteEntradaAjuste[]
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts (varias recargas: carga inicial, eventos de socket y tras cada escritura) y hooks/compras/useDevolucionesCompra.ts
   */
  async listarComprobantesEntradaMovimientos(limit?: number): Promise<ComprobanteEntradaAjuste[]> {
    const resp = await apiFetch(`/api/inventario/compras/comprobantes-entrada${buildQuery({ limit })}`, { method: 'GET' });
    return (resp?.data ?? []) as ComprobanteEntradaAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/compras/recepciones/{recepcionId}/detalle
   * Parámetros: recepcionId (ruta, codificado)
   * Respuesta: ComprobanteEntradaDetalle
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: solo comparte la petición en curso del mismo id (sin caché posterior).
   * La usan: hooks/useInventario.ts, hooks/compras/useDevolucionesCompra.ts, presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts y presentation/pages/admin/components/InventarioReporteKardexModal.tsx (directo desde el componente)
   */
  async obtenerDetalleComprobanteEntrada(recepcionId: string): Promise<ComprobanteEntradaDetalle> {
    const id = String(recepcionId || '').trim();
    const existente = detalleComprobanteEnCurso.get(id);
    if (existente) return existente;

    const solicitud = apiFetch(`/api/inventario/compras/recepciones/${encodeURIComponent(id)}/detalle`, {
      method: 'GET',
    }).then((resp) => resp?.data as ComprobanteEntradaDetalle);
    detalleComprobanteEnCurso.set(id, solicitud);
    try {
      return await solicitud;
    } finally {
      if (detalleComprobanteEnCurso.get(id) === solicitud) detalleComprobanteEnCurso.delete(id);
    }
  },

  /**
   * POST /api/inventario/movimientos/traslado
   * Parámetros: sku, bodegas, cantidad y documentoRelacionado. Respuesta: { salida, entrada }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarTraslado(payload: {
    sku: string;
    bodegaOrigen: string;
    bodegaDestino: string;
    cantidad: number;
    tipoMovimientoConfigId?: string;
    motivo?: string;
    documentoRelacionado?: { tipo: string; numero: string };
  }): Promise<{ salida: InventarioMovimiento; entrada: InventarioMovimiento }> {
    const resp = await apiFetch('/api/inventario/movimientos/traslado', { method: 'POST', body: payload });
    return resp?.data as { salida: InventarioMovimiento; entrada: InventarioMovimiento };
  },

  async stockActual(params?: { bodega?: string; sku?: string; proveedorId?: string }): Promise<StockActualItem[]> {
    const resp = await apiFetch(
      `/api/inventario/reportes/stock-actual${buildQuery({
        bodega: params?.bodega,
        sku: params?.sku,
        proveedorId: params?.proveedorId,
      })}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as StockActualItem[];
  },

  /** Proveedores presentes en el stock actual, para poblar el filtro de la tabla. */
  async proveedoresStockActual(params?: { bodega?: string; sku?: string }): Promise<ProveedorStockOpcion[]> {
    const resp = await apiFetch(
      `/api/inventario/reportes/stock-actual/proveedores${buildQuery({ bodega: params?.bodega, sku: params?.sku })}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as ProveedorStockOpcion[];
  },
};
