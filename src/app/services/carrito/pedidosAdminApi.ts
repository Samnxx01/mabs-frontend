/**
 * Peticiones administrativas sobre pedidos aprobados, sus estados, facturas, procesos en curso, auditorías y venta manual.
 */

import { apiFetch } from '../api';
import type {
  AuditoriaProductoCheck,
  AuditoriaProductoFiltros,
  ComisionWompiResumen,
  PedidoAprobado,
  PedidoEstadoCatalogo,
  PedidoSeguimiento,
  ProcesoCarrito,
  ProcesosCarritoResponse,
  VentaReferenciaAdmin,
} from './carritoTipos';

/** Operaciones de administración de pedidos y ventas. */
export const pedidosAdminApi = {
  /** Admin: pedidos con pago aprobado y venta completada */
  async reaplicarKardexPedido(carritoId: string): Promise<{ ok: boolean; msg?: string; movimientosKardex?: unknown[] }> {
    return apiFetch(`/api/carrito/admin/pedidos-aprobados/${carritoId}/reaplicar-kardex`, {
      method: 'POST',
      body: {},
    });
  },

  async listarPedidosAprobados(params: { limit?: number; skip?: number; q?: string } = {}): Promise<{
    total: number;
    totalVentasAprobadas: number;
    totalVentasSinImpuestos: number;
    totalImpuestosVentas: number;
    comisionWompiEstimada: ComisionWompiResumen;
    moneda: string;
    data: PedidoAprobado[];
  }> {
    const qs = new URLSearchParams();
    if (params.limit != null) qs.set('limit', String(params.limit));
    if (params.skip != null) qs.set('skip', String(params.skip));
    if (params.q) qs.set('q', params.q);
    const query = qs.toString();
    const resp = await apiFetch(
      `/api/carrito/admin/pedidos-aprobados${query ? `?${query}` : ''}`,
      { method: 'GET' },
    );
    return {
      total: Number(resp.total || 0),
      totalVentasAprobadas: Number(resp.totalVentasAprobadas || 0),
      totalVentasSinImpuestos: Number(resp.totalVentasSinImpuestos || 0),
      totalImpuestosVentas: Number(resp.totalImpuestosVentas || 0),
      comisionWompiEstimada: {
        comisionBase: Number(resp.comisionWompiEstimada?.comisionBase || 0),
        ivaComision: Number(resp.comisionWompiEstimada?.ivaComision || 0),
        descuentoTotal: Number(resp.comisionWompiEstimada?.descuentoTotal || 0),
        netoEstimado: Number(resp.comisionWompiEstimada?.netoEstimado || 0),
      },
      moneda: String(resp.moneda || 'COP'),
      data: (resp.data || []) as PedidoAprobado[],
    };
  },

  async listarEstadosPedido(incluirInactivos = true): Promise<{ scopeKey: string; data: PedidoEstadoCatalogo[] }> {
    const resp = await apiFetch(`/api/carrito/admin/estados-pedido?incluirInactivos=${incluirInactivos}`, { method: 'GET' });
    return { scopeKey: String(resp.scopeKey || 'GLOBAL'), data: (resp.data || []) as PedidoEstadoCatalogo[] };
  },

  async guardarEstadoPedido(payload: Partial<PedidoEstadoCatalogo>): Promise<PedidoEstadoCatalogo> {
    const resp = await apiFetch('/api/carrito/admin/estados-pedido', { method: 'POST', body: payload });
    return resp.data as PedidoEstadoCatalogo;
  },

  async actualizarEstadoPedido(carritoId: string, payload: { estadoId?: string | null; codigo?: string; observacion?: string }): Promise<PedidoSeguimiento> {
    const resp = await apiFetch(`/api/carrito/admin/pedidos-aprobados/${carritoId}/estado`, { method: 'PATCH', body: payload });
    return resp.data as PedidoSeguimiento;
  },

  async generarFacturaElectronicaPedido(carritoId: string): Promise<{ ok: boolean; msg?: string; creada?: boolean }> {
    return apiFetch(`/api/carrito/admin/pedidos-aprobados/${carritoId}/factura-electronica`, {
      method: 'POST',
      body: {},
    });
  },

  /**
   * Anula una factura de venta NO transmitida a la DIAN y reversa su kardex con contrapartida.
   * Endpoint: POST /api/carrito/admin/facturas/{id}/anular — 200 `{ ok, msg, data }`; 409 con `codigo: REQUIERE_NOTA_CREDITO`
   * si ya fue transmitida.
   */
  async anularFacturaPedido(invoiceId: string, motivo: string): Promise<{ ok: boolean; msg?: string; data?: { facturaId: string; movimientosReversados: number; facturaElectronicaRevertida: boolean } }> {
    return apiFetch(`/api/carrito/admin/facturas/${encodeURIComponent(invoiceId)}/anular`, { method: 'POST', body: { motivo: motivo.trim() } });
  },

  async reenviarCorreoFacturaPedido(carritoId: string): Promise<{
    ok: boolean;
    msg?: string;
    data?: {
      enviado?: boolean;
      destinatario?: string;
      facturaInternaAdjunta?: boolean;
      facturaElectronicaAdjunta?: boolean;
    };
  }> {
    return apiFetch(`/api/carrito/admin/pedidos-aprobados/${carritoId}/reenviar-correo-factura`, {
      method: 'POST',
      body: {},
    });
  },

  async listarProcesosEnCurso(params: { minutos?: number; limit?: number } = {}): Promise<ProcesosCarritoResponse> {
    const qs = new URLSearchParams();
    if (params.minutos != null) qs.set('minutos', String(params.minutos));
    if (params.limit != null) qs.set('limit', String(params.limit));
    const resp = await apiFetch(`/api/carrito/admin/procesos-en-curso?${qs.toString()}`, { method: 'GET' });
    return {
      total: Number(resp.total || 0),
      resumen: {
        publicos: Number(resp.resumen?.publicos || 0),
        autenticados: Number(resp.resumen?.autenticados || 0),
        enPago: Number(resp.resumen?.enPago || 0),
        abandonados: Number(resp.resumen?.abandonados || 0),
      },
      data: (resp.data || []) as ProcesoCarrito[],
    };
  },

  async listarAuditoriasProducto(params: AuditoriaProductoFiltros = {}): Promise<{ total: number; data: AuditoriaProductoCheck[] }> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim()) qs.set(key, String(value));
    });
    const resp = await apiFetch(`/api/carrito/admin/auditorias-productos?${qs.toString()}`, { method: 'GET' });
    return { total: Number(resp.total || 0), data: (resp.data || []) as AuditoriaProductoCheck[] };
  },

  async listarVentasReferencias(params: { q?: string; estado?: string; limit?: number; skip?: number } = {}): Promise<{ total: number; data: VentaReferenciaAdmin[] }> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim()) qs.set(key, String(value));
    });
    const query = qs.toString();
    const resp = await apiFetch(`/api/carrito/admin/ventas-referencias${query ? `?${query}` : ''}`, { method: 'GET' });
    return { total: Number(resp.total || 0), data: (resp.data || []) as VentaReferenciaAdmin[] };
  },

  async previsualizarVentaManual(items: Array<Record<string, unknown>>): Promise<{ data: Record<string, unknown> }> {
    return apiFetch('/api/carrito/admin/venta-manual/previsualizar', { method: 'POST', body: { items } });
  },

  async listarReferidoresBypassPipelineB(): Promise<{ data: Array<Record<string, unknown>> }> {
    return apiFetch('/api/carrito/admin/venta-manual/referidores', { method: 'GET' });
  },

  async crearVentaManual(payload: Record<string, unknown>): Promise<{ data: Record<string, unknown> }> {
    return apiFetch('/api/carrito/admin/venta-manual', { method: 'POST', body: payload });
  },
};
