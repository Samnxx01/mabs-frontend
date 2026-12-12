/**
 * Gestión administrativa de productos: alta, edición, baja, media, Excel y códigos de barras.
 */

import type {
  AdminProductoPayload,
  BackendProducto,
  BackendProductoActualizado,
  FiltrosProductos,
  ProductoConStock,
  ProductoPrecioHistorialItem,
  ProductoVentaMedia,
} from './productosTipos';
import { apiFetch } from '../api';

/** Operaciones administrativas de productos. */
export const productosAdminApi = {
  /**
   * Endpoint: GET /api/productos/listar (con sesión).
   * Respuesta: BackendProducto[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario, presentation/pages/admin/components/hooks/useConfigComprobante.
   */
  async listarProductosAdmin(filtros: FiltrosProductos = {}): Promise<BackendProducto[]> {
    const params = new URLSearchParams();
    if (filtros.categoria) params.set('categoria', filtros.categoria);
    if (filtros.tipo) params.set('tipo', filtros.tipo);
    if (filtros.estadoCatalogo) params.set('estadoCatalogo', filtros.estadoCatalogo);
    if (filtros.resumenInventario) params.set('resumenInventario', 'true');
    const query = params.toString() ? `?${params.toString()}` : '';
    const resp = await apiFetch(`/api/productos/listar${query}`, { method: 'GET' });
    return (resp?.data ?? []) as BackendProducto[];
  },

  /**
   * Endpoint: GET /api/productos/admin/ventas/listar.
   * Respuesta: BackendProducto[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, presentation/pages/admin/components/hooks/useVentaManualModal, services/dashboardVentaService.
   */
  async listarProductosVentasAdmin(): Promise<BackendProducto[]> {
    const resp = await apiFetch('/api/productos/admin/ventas/listar', { method: 'GET' });
    return (resp?.data ?? []) as BackendProducto[];
  },

  /**
   * Endpoint: GET /api/productos/admin/{id}.
   * Respuesta: BackendProducto. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos.
   */
  async obtenerProductoAdmin(id: string): Promise<BackendProducto> {
    const resp = await apiFetch(`/api/productos/admin/${id}`, { method: 'GET' });
    return resp?.data as BackendProducto;
  },

  /**
   * Detalle completo (producto + categoría + relación de venta + stock disponible) por código de barras escaneado.
   * Endpoint: GET /api/productos/admin/buscar-por-codigo?codigoBarras.
   * Respuesta: ProductoConStock. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/admin/components/ProductoDetalleEscaneoModal.
   */
  async buscarProductoPorCodigoBarras(codigoBarras: string): Promise<ProductoConStock> {
    const resp = await apiFetch(`/api/productos/admin/buscar-por-codigo?codigoBarras=${encodeURIComponent(codigoBarras)}`, { method: 'GET' });
    return resp?.data as ProductoConStock;
  },

  /**
   * Endpoint: POST /api/productos/admin/crear.
   * Respuesta: BackendProducto. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useInventario, services/admin/gestionProductosMediaService.
   */
  async crearProductoAdmin(payload: AdminProductoPayload): Promise<BackendProducto> {
    const resp = await apiFetch('/api/productos/admin/crear', { method: 'POST', body: payload });
    return resp?.data as BackendProducto;
  },

  /**
   * Endpoint: PUT /api/productos/admin/{id}.
   * Respuesta: BackendProductoActualizado. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario, services/admin/gestionProductosMediaService.
   */
  async actualizarProductoAdmin(id: string, payload: Partial<AdminProductoPayload>): Promise<BackendProductoActualizado> {
    const resp = await apiFetch(`/api/productos/admin/${id}`, { method: 'PUT', body: payload });
    return resp?.data as BackendProductoActualizado;
  },

  /**
   * Activa o desactiva "afecta inventario" en varios productos a la vez.
   * Endpoint: PUT /api/productos/admin/afecta-inventario/masivo.
   * Respuesta: resumen { solicitados, actualizados, sinRelacion }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos.
   */
  async actualizarAfectaInventarioMasivo(
    ids: string[],
    afectaInventario: boolean,
  ): Promise<{ solicitados: number; actualizados: number; sinRelacion: number; afectaInventario: boolean }> {
    const resp = await apiFetch('/api/productos/admin/afecta-inventario/masivo', {
      method: 'PUT',
      body: { ids, afectaInventario },
    });
    return resp?.data;
  },

  /**
   * Asigna un tipo de producto parametrizado a uno o varios SKU (uno a uno = lista de un id).
   * Endpoint: PUT /api/productos/admin/tipo/masivo.
   * Respuesta: resumen { solicitados, actualizados, sinCambio, noEncontrados }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal.
   */
  async actualizarTipoMasivo(
    ids: string[],
    tipo: string,
  ): Promise<{ solicitados: number; actualizados: number; sinCambio: number; noEncontrados: number; tipo: string }> {
    const resp = await apiFetch('/api/productos/admin/tipo/masivo', {
      method: 'PUT',
      body: { ids, tipo },
    });
    return resp?.data;
  },

  /**
   * Endpoint: GET /api/productos/admin/{id}/historial-precio?limit=50.
   * Respuesta: { total, data }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/admin/components/InventarioSkuModal.
   */
  async obtenerHistorialPrecioProducto(id: string): Promise<{ total: number; data: ProductoPrecioHistorialItem[] }> {
    const resp = await apiFetch(`/api/productos/admin/${id}/historial-precio?limit=50`, { method: 'GET' });
    return { total: Number(resp?.total || 0), data: (resp?.data || []) as ProductoPrecioHistorialItem[] };
  },

  /**
   * Endpoint: POST /api/productos/admin/ventas/{relacionId}/media (multipart).
   * Respuesta: ProductoVentaMedia. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: services/admin/gestionProductosMediaService.
   */
  async subirMediaProductoVenta(
    relacionId: string,
    file: File,
    options: { duracionSegundos?: number; principal?: boolean } = {},
  ): Promise<ProductoVentaMedia> {
    const formData = new FormData();
    formData.append('media', file);
    if (typeof options.duracionSegundos === 'number') {
      formData.append('duracionSegundos', String(options.duracionSegundos));
    }
    if (options.principal === false) {
      formData.append('principal', 'false');
    }
    const resp = await apiFetch(`/api/productos/admin/ventas/${relacionId}/media`, {
      method: 'POST',
      body: formData,
    });
    return resp?.data as ProductoVentaMedia;
  },

  /**
   * Endpoint: DELETE /api/productos/admin/ventas/media/{mediaId}.
   * Respuesta: void. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: services/admin/gestionProductosMediaService.
   */
  async eliminarMediaProductoVenta(mediaId: string): Promise<void> {
    await apiFetch(`/api/productos/admin/ventas/media/${mediaId}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: DELETE /api/productos/admin/desactivar/{id}.
   * Respuesta: void. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario.
   */
  async desactivarProductoAdmin(id: string): Promise<void> {
    await apiFetch(`/api/productos/admin/desactivar/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: DELETE /api/productos/admin/eliminar/{id}.
   * Respuesta: { eliminadoFisicamente, msg }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario.
   */
  async eliminarProductoAdmin(id: string): Promise<{ eliminadoFisicamente: boolean; msg?: string }> {
    const resp = await apiFetch(`/api/productos/admin/eliminar/${id}`, { method: 'DELETE' });
    return { eliminadoFisicamente: resp?.eliminadoFisicamente === true, msg: resp?.msg };
  },

  /**
   * Endpoint: POST /api/productos/admin/exportar/excel (respuesta binaria).
   * Respuesta: void; descarga el archivo desde el navegador. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useInventario.
   */
  async exportarProductosExcel(filtros: { tipo?: string; productoIds?: string[] } = {}): Promise<void> {
    const response = await apiFetch('/api/productos/admin/exportar/excel', {
      method: 'POST',
      body: {
        tipo: filtros.tipo,
        productoIds: filtros.productoIds ?? [],
      },
      responseType: 'raw',
    }) as Response;
    if (!response.ok) {
      let msg = 'No se pudo exportar el catalogo.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch { /* ignore */ }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = (filtros.productoIds?.length ?? 0) > 0
      ? 'productos-seleccionados.xlsx'
      : 'plantilla-productos.xlsx';
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Endpoint: POST /api/productos/admin/importar/excel (multipart).
   * Respuesta: { total, insertados, errores, secuencia }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useInventario.
   */
  async importarProductosExcel(file: File): Promise<{
    total: number;
    insertados: number;
    errores: { fila: number; error: string }[];
    secuencia: { codigo: string; contadorAnterior: number; contadorNuevo: number; incrementados: number } | null;
  }> {
    const formData = new FormData();
    formData.append('archivo', file);
    const resp = await apiFetch('/api/productos/admin/importar/excel', {
      method: 'POST',
      body: formData,
    });
    return resp as {
      total: number;
      insertados: number;
      errores: { fila: number; error: string }[];
      secuencia: { codigo: string; contadorAnterior: number; contadorNuevo: number; incrementados: number } | null;
    };
  },

  /**
   * Endpoint: GET /api/productos/admin/codigos-barras/registrados.
   * Respuesta: Set de IDs de producto. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useInventario.
   */
  async listarCodigosBarrasRegistrados(): Promise<Set<string>> {
    const resp = await apiFetch('/api/productos/admin/codigos-barras/registrados', { method: 'GET' }) as { data: string[] };
    return new Set(resp.data);
  },

  /**
   * Endpoint: DELETE /api/productos/admin/{id}/codigo-barras.
   * Respuesta: void. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useInventario.
   */
  async eliminarCodigoBarrasAdmin(id: string): Promise<void> {
    await apiFetch(`/api/productos/admin/${id}/codigo-barras`, { method: 'DELETE' });
  },
};
