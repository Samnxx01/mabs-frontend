/**
 * Categorías (con su media) y tipos de producto.
 */

import type {
  BackendCategoria,
  BackendTipoProducto,
  CategoriaMedia,
  CategoriaPayload,
  TipoProductoPayload,
} from './productosTipos';
import { apiFetch, apiFetchPublic } from '../api';
import { mapCategoriaConMediaUrl, mediaSrc } from './productosMapeo';

/** Operaciones de categorías y tipos de producto. */
export const categoriasApi = {
  /**
   * Lista categorías activas del catálogo
   * Endpoint: GET /api/productos/categorias (público).
   * Respuesta: BackendCategoria[] con la URL de media resuelta. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, presentation/pages/admin/components/reglas-contables/hooks/useReglaContableFormSubmodal, presentation/pages/home/hooks/useHome, presentation/pages/productos/Productos.
   */
  async listarCategorias(): Promise<BackendCategoria[]> {
    const resp = await apiFetchPublic('/api/productos/categorias');
    const rows = (resp?.data ?? []) as BackendCategoria[];
    return rows.map(mapCategoriaConMediaUrl);
  },

  /**
   * Endpoint: POST /api/productos/categorias/{id}/media (multipart).
   * Respuesta: CategoriaMedia. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos.
   */
  async subirMediaCategoria(
    categoriaId: string,
    file: File,
    duracionSegundos?: number
  ): Promise<CategoriaMedia> {
    const formData = new FormData();
    formData.append('media', file);
    if (typeof duracionSegundos === 'number') {
      formData.append('duracionSegundos', String(duracionSegundos));
    }
    const resp = await apiFetch(`/api/productos/categorias/${categoriaId}/media`, {
      method: 'POST',
      body: formData,
    });
    const media = resp?.data as CategoriaMedia;
    return { ...media, url: mediaSrc(media.url) };
  },

  /**
   * Endpoint: GET /api/productos/tipos (con marca de tiempo anti-caché).
   * Respuesta: BackendTipoProducto[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario, presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal, services/admin/membresiaConfiguracionService.
   */
  async listarTiposProducto(): Promise<BackendTipoProducto[]> {
    // Con sesión: solo la consumen pantallas de administración (productos, inventario, membresía).
    const resp = await apiFetch('/api/productos/tipos?_=' + Date.now());
    return (resp?.data ?? []) as BackendTipoProducto[];
  },

  /**
   * Endpoint: POST /api/productos/categorias.
   * Respuesta: BackendCategoria. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos.
   */
  async crearCategoria(payload: CategoriaPayload): Promise<BackendCategoria> {
    const resp = await apiFetch('/api/productos/categorias', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as BackendCategoria;
  },

  /**
   * Endpoint: PUT /api/productos/categorias/{id}.
   * Respuesta: BackendCategoria. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos.
   */
  async actualizarCategoria(
    id: string,
    payload: { nombre?: string; descripcion?: string; estado?: boolean }
  ): Promise<BackendCategoria> {
    const resp = await apiFetch(`/api/productos/categorias/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
    return resp?.data as BackendCategoria;
  },

  /**
   * Elimina solo si no tiene subcategorías, productos ni reglas contables asociadas (409 si está en uso).
   * Endpoint: DELETE /api/productos/categorias/{id}.
   * Respuesta: { msg }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos.
   */
  async eliminarCategoria(id: string): Promise<{ msg?: string }> {
    const resp = await apiFetch(`/api/productos/categorias/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return { msg: resp?.msg };
  },

  /**
   * Endpoint: POST /api/productos/tipos.
   * Respuesta: BackendTipoProducto. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario.
   */
  async crearTipoProducto(payload: TipoProductoPayload): Promise<BackendTipoProducto> {
    const resp = await apiFetch('/api/productos/tipos', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as BackendTipoProducto;
  },

  /**
   * Endpoint: PUT /api/productos/tipos/{id}.
   * Respuesta: BackendTipoProducto. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario.
   */
  async actualizarTipoProducto(id: string, payload: TipoProductoPayload): Promise<BackendTipoProducto> {
    const resp = await apiFetch(`/api/productos/tipos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
    return resp?.data as BackendTipoProducto;
  },

  /**
   * Endpoint: DELETE /api/productos/tipos/{id}.
   * Respuesta: void. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, hooks/useInventario.
   */
  async eliminarTipoProducto(id: string): Promise<void> {
    await apiFetch(`/api/productos/tipos/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
