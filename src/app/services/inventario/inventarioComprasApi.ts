/**
 * Proveedores, órdenes de compra y recepciones.
 */

import type {
  EliminarOrdenCompraResponse,
  InventarioOrdenCompra,
  InventarioProveedor,
  InventarioTipoProveedor,
  OrdenCompraItemLinea,
  RecepcionOrdenCompraPayload,
  RecepcionOrdenCompraResponse,
  RevisionOrdenCompra,
  SiguienteNumeroOrdenCompra,
} from './inventarioComprasTipos';
import { apiFetch } from '../api';
import { buildQuery, listaDesdeResp } from './inventarioApiComun';

/** Operaciones de compras. */
export const inventarioComprasApi = {
  /**
   * Endpoint: GET /api/inventario/compras/proveedores
   * Parámetros: ninguno
   * Respuesta: InventarioProveedor[] (activos, sin paginar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts, presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts, presentation/pages/admin/Proveedores.tsx (directo desde el componente), ParametrizacionContable/hooks/useReglasContablesParametrizacion.ts y services/compras/catalogosDevolucionService.ts
   */
  async listarProveedoresCompra(): Promise<InventarioProveedor[]> {
    const resp = await apiFetch('/api/inventario/compras/proveedores', { method: 'GET' });
    return listaDesdeResp<InventarioProveedor>(resp);
  },

  /**
   * Responsabilidades fiscales DIAN (Lista 48 del RUT) asignadas al proveedor.
   * Endpoint: GET /api/inventario/compras/proveedores/{id}/responsabilidades
   * Parámetros: proveedorId (ruta, codificado)
   * Respuesta: Array<{ responsabilidadCodigo, nombre }>
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts y presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx (directo desde el componente)
   */
  async listarResponsabilidadesProveedor(
    proveedorId: string
  ): Promise<Array<{ responsabilidadCodigo: string; nombre: string }>> {
    const resp = await apiFetch(
      `/api/inventario/compras/proveedores/${encodeURIComponent(proveedorId)}/responsabilidades`,
      { method: 'GET' }
    );
    return (resp?.data ?? []) as Array<{ responsabilidadCodigo: string; nombre: string }>;
  },

  /**
   * Reemplaza el set de responsabilidades fiscales DIAN del proveedor (códigos del catálogo).
   * Endpoint: PUT /api/inventario/compras/proveedores/{id}/responsabilidades
   * Parámetros: proveedorId (ruta) y responsabilidades (cuerpo)
   * Respuesta: { msg }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx (directo desde el componente)
   */
  async guardarResponsabilidadesProveedor(
    proveedorId: string,
    responsabilidades: string[]
  ): Promise<{ msg?: string }> {
    const resp = await apiFetch(
      `/api/inventario/compras/proveedores/${encodeURIComponent(proveedorId)}/responsabilidades`,
      { method: 'PUT', body: { responsabilidades } }
    );
    return { msg: resp?.msg };
  },

  /**
   * Endpoint: GET /api/inventario/compras/proveedores/tipos
   * Parámetros: ninguno
   * Respuesta: InventarioTipoProveedor[]
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts y services/compras/catalogosDevolucionService.ts
   */
  async listarTiposProveedor(): Promise<InventarioTipoProveedor[]> {
    const resp = await apiFetch('/api/inventario/compras/proveedores/tipos', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoProveedor[];
  },

  /**
   * Endpoint: POST /api/inventario/compras/proveedores/tipos
   * Parámetros: payload { codigo?, nombre, descripcion? }
   * Respuesta: InventarioTipoProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async crearTipoProveedor(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
  }): Promise<InventarioTipoProveedor> {
    const resp = await apiFetch('/api/inventario/compras/proveedores/tipos', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoProveedor;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/proveedores/tipos/{id}
   * Parámetros: id (ruta) y payload parcial
   * Respuesta: InventarioTipoProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async actualizarTipoProveedor(
    id: string,
    payload: Partial<Pick<InventarioTipoProveedor, 'codigo' | 'nombre' | 'descripcion' | 'estado'>>
  ): Promise<InventarioTipoProveedor> {
    const resp = await apiFetch(`/api/inventario/compras/proveedores/tipos/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioTipoProveedor;
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/proveedores/tipos/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async eliminarTipoProveedor(id: string): Promise<void> {
    await apiFetch(`/api/inventario/compras/proveedores/tipos/${id}`, { method: 'DELETE' });
  },

  /**
   * GET /api/inventario/compras/ordenes?page&limit — una página de órdenes con el total.
   * Endpoint: GET /api/inventario/compras/ordenes?page&limit&sku
   * Parámetros: page, limit, sku?
   * Respuesta: { data: InventarioOrdenCompra[], total }
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async listarOrdenesCompraPaginado(params: { page: number; limit: number; sku?: string }): Promise<{ data: InventarioOrdenCompra[]; total: number }> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as InventarioOrdenCompra[];
    return { data, total: Number(resp?.total ?? data.length) };
  },

  /**
   * TODAS las órdenes (para selectores y validaciones), recorriendo las páginas hasta completar el total: sin truncar en silencio.
   * Endpoint: GET /api/inventario/compras/ordenes?page&limit=100 (en cascada hasta completar el total)
   * Parámetros: ninguno
   * Respuesta: InventarioOrdenCompra[] completas
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async listarOrdenesCompraCompletas(): Promise<InventarioOrdenCompra[]> {
    const todas: InventarioOrdenCompra[] = [];
    for (let page = 1; ; page += 1) {
      const respuesta = await this.listarOrdenesCompraPaginado({ page, limit: 100 });
      todas.push(...respuesta.data);
      if (!respuesta.data.length || todas.length >= respuesta.total) return todas;
    }
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes
   * Parámetros: limit?, sku?
   * Respuesta: InventarioOrdenCompra[] (sin paginar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async listarOrdenesCompra(params: { limit?: number; sku?: string } = {}): Promise<InventarioOrdenCompra[]> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes${buildQuery(params)}`, { method: 'GET' });
    return listaDesdeResp<InventarioOrdenCompra>(resp);
  },

  /**
   * GET /api/inventario/compras/ordenes/:id/revision — revisión de solo lectura: proveedor de la orden vs kardex.
   * Endpoint: GET /api/inventario/compras/ordenes/{id}/revision
   * Parámetros: id (ruta)
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async revisarOrdenCompra(id: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/revision`, { method: 'GET' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * POST /api/inventario/compras/ordenes/:id/sincronizar-proveedor — sin cuerpo: no cambia datos ni proveedor.
   * Devuelve la revisión y el backend emite el refresco de stock, movimientos y comprobantes.
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/sincronizar-proveedor
   * Parámetros: id (ruta), sin cuerpo
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async sincronizarProveedorOrdenCompra(id: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/sincronizar-proveedor`, { method: 'POST' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/movimientos/:movimientoId/revision — misma revisión desde un movimiento de kardex.
   * Endpoint: GET /api/inventario/compras/movimientos/{movimientoId}/revision
   * Parámetros: movimientoId (ruta)
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async revisarMovimientoCompra(movimientoId: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/movimientos/${movimientoId}/revision`, { method: 'GET' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/ordenes/:id
   * Endpoint: GET /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta)
   * Respuesta: InventarioOrdenCompra con tarifa vigente por línea
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts, presentation/pages/admin/components/InventarioComprobanteEntradaParamModal.tsx y presentation/pages/admin/components/InventarioOrdenCompraDetallesModal.tsx (directo desde los componentes)
   */
  async obtenerOrdenCompra(id: string): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'GET' });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/ordenes/:id/conciliacion
   * Endpoint: GET /api/inventario/compras/ordenes/{id}/conciliacion
   * Parámetros: id (ruta)
   * Respuesta: reporte de conciliación (sin tipar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async obtenerConciliacionOrdenCompra(id: string): Promise<unknown> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/conciliacion`, { method: 'GET' });
    return resp?.data;
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes/siguiente-numero
   * Parámetros: ninguno
   * Respuesta: { year, secuencial, numeroOrden } (vista previa, no reserva)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async obtenerSiguienteNumeroOrdenCompra(): Promise<SiguienteNumeroOrdenCompra> {
    const resp = await apiFetch('/api/inventario/compras/ordenes/siguiente-numero', { method: 'GET' });
    return resp?.data as SiguienteNumeroOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes
   * Parámetros: payload de la orden (proveedor, concepto, remisión o factura, items)
   * Respuesta: InventarioOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async crearOrdenCompra(payload: {
    numeroRemision?: string;
    numeroFacturaElectronico?: string;
    concepto: string;
    justificacion?: string;
    proveedor: { id?: string; nombre: string; nit: string };
    items: OrdenCompraItemLinea[];
  }): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch('/api/inventario/compras/ordenes', { method: 'POST', body: payload });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/importar-json
   * Parámetros: archivo (multipart, campo archivo)
   * Respuesta: { total, ordenes }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 409, 413, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async importarOrdenesCompraJson(archivo: File): Promise<{
    total: number;
    ordenes: InventarioOrdenCompra[];
  }> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    const resp = await apiFetch('/api/inventario/compras/ordenes/importar-json', {
      method: 'POST',
      body: formData,
    });
    return {
      total: Number(resp?.total || 0),
      ordenes: Array.isArray(resp?.ordenes) ? resp.ordenes as InventarioOrdenCompra[] : [],
    };
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes/importar-json/plantilla?formato
   * Parámetros: formato xlsx o json
   * Respuesta: void (descarga el archivo en el navegador)
   * Errores: lanza Error con el msg del servidor si la respuesta no es ok (400, 401, 403, 500). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async descargarPlantillaImportacionOrdenes(formato: 'xlsx' | 'json'): Promise<void> {
    const response = await apiFetch(
      `/api/inventario/compras/ordenes/importar-json/plantilla?formato=${formato}`,
      { method: 'GET', responseType: 'raw' },
    ) as Response;
    if (!response.ok) {
      let msg = 'No se pudo descargar la plantilla.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plantilla-ordenes-compra.${formato}`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Endpoint: PUT /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta) y payload con justificacion
   * Respuesta: InventarioOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async actualizarOrdenCompra(
    id: string,
    payload: {
      numeroRemision?: string;
      numeroFacturaElectronico?: string;
      justificacion: string;
      proveedor: { id?: string; nombre: string; nit: string };
      items: OrdenCompraItemLinea[];
    }
  ): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/confirmar
   * Parámetros: id (ruta)
   * Respuesta: { orden, comprobanteContable }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/InventarioOrdenCompraDetallesModal.tsx (directo desde el componente)
   */
  async confirmarOrdenCompra(id: string): Promise<{
    orden: InventarioOrdenCompra;
    comprobanteContable: {
      numero: string;
      tipo: string;
      documentoSoporteId?: string | null;
      comprobanteId: string;
      totalMovimientos: number;
    };
  }> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/confirmar`, { method: 'POST' });
    return resp?.data as {
      orden: InventarioOrdenCompra;
      comprobanteContable: {
        numero: string;
        tipo: string;
        documentoSoporteId?: string | null;
        comprobanteId: string;
        totalMovimientos: number;
      };
    };
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta) y cuerpo { justificacion, confirmarCasoOmiso? }
   * Respuesta: EliminarOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async eliminarOrdenCompra(id: string, payload: { justificacion: string; confirmarCasoOmiso?: boolean }): Promise<EliminarOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'DELETE', body: payload });
    return resp?.data as EliminarOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/recepciones
   * Parámetros: id de la orden (ruta) y payload del comprobante
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/InventarioComprobanteEntradaParamModal.tsx (directo desde el componente) y services/inventario/inventarioMovimientosService.ts
   */
  async registrarRecepcionOrdenCompra(
    id: string,
    payload: RecepcionOrdenCompraPayload
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/recepciones`, { method: 'POST', body: payload });
    return resp?.data as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/confirmar
   * Parámetros: recepcionId (ruta) y cuerpo opcional (el backend lo ignora: /confirmar nunca mueve kardex)
   * Respuesta: RecepcionOrdenCompraResponse con msg del servidor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/components/InventarioComprobanteEntradaModal.tsx (directo desde el componente)
   */
  async confirmarRecepcionOrdenCompra(
    recepcionId: string,
    payload: { estado?: boolean; confirmar?: boolean; aplicarKardex?: boolean } = {}
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/confirmar`, {
      method: 'POST',
      body: payload,
    });
    const data = (resp?.data || {}) as RecepcionOrdenCompraResponse;
    return {
      ...data,
      aplicoKardex: data.aplicoKardex,
      msg: typeof resp?.msg === 'string' ? resp.msg : data.msg,
    };
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/kardex
   * Parámetros: recepcionId (ruta)
   * Respuesta: RecepcionOrdenCompraResponse con msg del servidor (mueve stock y ledger)
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: services/inventario/inventarioMovimientosService.ts
   */
  async registrarKardexRecepcionOrdenCompra(
    recepcionId: string,
    payload: { estado?: boolean; confirmar?: boolean; aplicarKardex?: boolean } = {}
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/kardex`, {
      method: 'POST',
      body: payload,
    });
    const data = (resp?.data || {}) as RecepcionOrdenCompraResponse;
    return { ...data, msg: typeof resp?.msg === 'string' ? resp.msg : data.msg };
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/anular
   * Parámetros: recepcionId (ruta) y justificacion (cuerpo, mínimo 5 caracteres)
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts y presentation/pages/admin/components/InventarioComprobanteEntradaModal.tsx (directo desde el componente)
   */
  async anularRecepcionOrdenCompra(
    recepcionId: string,
    justificacion: string
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/anular`, {
      method: 'POST',
      body: { justificacion },
    });
    return (resp?.data || {}) as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/proveedores
   * Parámetros: payload del proveedor (nombre, nit y opcionales)
   * Respuesta: InventarioProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 500, 503 y red); un NIT repetido llega como 400. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async crearProveedorCompra(payload: {
    nombre: string;
    nit: string;
    correo?: string;
    telefono?: string;
    direccion?: string;
    aplicaIva?: boolean;
    tipoProveedorId?: string;
    paisId?: string;
    departamentoId?: string;
    ciudadId?: string;
    /** Códigos DIAN (Lista 48). El backend los persiste en la misma transacción. Vacío/ausente = sin cambios. */
    responsabilidadesFiscales?: string[];
  }): Promise<InventarioProveedor> {
    const resp = await apiFetch('/api/inventario/compras/proveedores', { method: 'POST', body: payload });
    return resp?.data as InventarioProveedor;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/recepciones/{recepcionId}
   * Parámetros: recepcionId (ruta) y payload { items }
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts
   */
  async actualizarComprobanteEntradaPendiente(
    recepcionId: string,
    payload: { items: Array<{ ordenItemIndex?: number | null; sku: string; cantidadRecibida: number }> },
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${encodeURIComponent(recepcionId)}`, {
      method: 'PUT',
      body: payload,
    });
    return (resp?.data || {}) as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/proveedores/{id}
   * Parámetros: id (ruta) y payload del proveedor
   * Respuesta: InventarioProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async actualizarProveedorCompra(id: string, payload: {
    nombre: string; nit: string; correo?: string; telefono?: string; direccion?: string;
    aplicaIva?: boolean; tipoProveedorId?: string; paisId?: string; departamentoId?: string; ciudadId?: string;
    /** Códigos DIAN (Lista 48). El backend los persiste en la misma transacción. Vacío/ausente = sin cambios. */
    responsabilidadesFiscales?: string[];
  }): Promise<InventarioProveedor> {
    const resp = await apiFetch(`/api/inventario/compras/proveedores/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioProveedor;
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/proveedores/{id}
   * Parámetros: id (ruta)
   * Respuesta: void (borrado lógico)
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async eliminarProveedorCompra(id: string): Promise<void> {
    await apiFetch(`/api/inventario/compras/proveedores/${id}`, { method: 'DELETE' });
  },
};
