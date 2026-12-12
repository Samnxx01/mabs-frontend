/**
 * Parametrización del catálogo: límites, tamaño de imágenes y mini carrito.
 */

import type { ProductoCatalogoLimites } from './productosTipos';
import { apiFetch } from '../api';
import type { ImagenCategoriasGlobal, ImagenConfig, ImagenEntidad } from '../../utils/imagenCategoria';
import type { ImagenCardConfig } from '../../utils/imagenCard';

/** Operaciones de parametrización del catálogo. */
export const productosConfigApi = {
  /**
   * Endpoint: GET /api/productos/admin/catalogo-config/limites.
   * Respuesta: ProductoCatalogoLimites. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useProductoCatalogoConfig.
   */
  async obtenerLimitesCatalogo(): Promise<ProductoCatalogoLimites> {
    const resp = await apiFetch('/api/productos/admin/catalogo-config/limites', { method: 'GET' });
    return resp?.data as ProductoCatalogoLimites;
  },

  /**
   * Endpoint: PUT /api/productos/admin/catalogo-config/limites.
   * Respuesta: ProductoCatalogoLimites. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useProductoCatalogoConfig.
   */
  async actualizarLimitesCatalogo(payload: Partial<ProductoCatalogoLimites>): Promise<ProductoCatalogoLimites> {
    const resp = await apiFetch('/api/productos/admin/catalogo-config/limites', { method: 'PUT', body: payload });
    return resp?.data as ProductoCatalogoLimites;
  },

  /**
   * Endpoint: GET /api/productos/catalogo-config/imagen-categorias (sin token).
   * Respuesta: ImagenCategoriasGlobal. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useImagenCategoriasGlobal.
   */
  async obtenerImagenCategoriasPublico(): Promise<ImagenCategoriasGlobal> {
    const resp = await apiFetch('/api/productos/catalogo-config/imagen-categorias', {
      method: 'GET',
      useAuth: false,
      logoutOn401: false,
    });
    return resp?.data as ImagenCategoriasGlobal;
  },

  /**
   * scope 'todos': tamaño global de la entidad (quita los overrides de cada ítem).
   * scope 'item': override en esa categoría/subcategoría; `imagen: null` lo elimina.
   * Endpoint: PUT /api/productos/admin/catalogo-config/imagen-categorias.
   * Respuesta: ImagenConfig | null. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/productos/useCategoriaImagenModal.
   */
  async actualizarImagenCategoria(payload: {
    entidad: ImagenEntidad;
    scope: 'todos' | 'item';
    itemId?: string;
    imagen: ImagenConfig | null;
  }): Promise<ImagenConfig | null> {
    const resp = await apiFetch('/api/productos/admin/catalogo-config/imagen-categorias', {
      method: 'PUT',
      body: payload,
    });
    return (resp?.data ?? null) as ImagenConfig | null;
  },

  /**
   * Endpoint: GET /api/productos/catalogo-config/imagen-card (sin token).
   * Respuesta: ImagenCardConfig. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useImagenCardGlobal.
   */
  async obtenerImagenCardPublico(): Promise<ImagenCardConfig> {
    const resp = await apiFetch('/api/productos/catalogo-config/imagen-card', {
      method: 'GET',
      useAuth: false,
      logoutOn401: false,
    });
    return resp?.data as ImagenCardConfig;
  },

  /**
   * scope 'todos': tamaño global (quita los overrides por producto).
   * scope 'producto': override en esa relación de venta; `imagenCard: null` lo elimina.
   * Endpoint: PUT /api/productos/admin/catalogo-config/imagen-card.
   * Respuesta: ImagenCardConfig | null. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/productos/useProductoImagenCardModal.
   */
  async actualizarImagenCard(payload: {
    scope: 'todos' | 'producto';
    relacionId?: string;
    imagenCard: ImagenCardConfig | null;
  }): Promise<ImagenCardConfig | null> {
    const resp = await apiFetch('/api/productos/admin/catalogo-config/imagen-card', {
      method: 'PUT',
      body: payload,
    });
    return (resp?.data ?? null) as ImagenCardConfig | null;
  },

  /**
   * Endpoint: GET /api/productos/catalogo-config/mini-carrito (sin token).
   * Respuesta: { sidePanelThreshold, maxVisibleProducts }. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: config/miniCartConfig.
   */
  async obtenerMiniCartConfigPublico(): Promise<{ sidePanelThreshold: number; maxVisibleProducts: number }> {
    const resp = await apiFetch('/api/productos/catalogo-config/mini-carrito', {
      method: 'GET',
      useAuth: false,
      logoutOn401: false,
    });
    return resp?.data as { sidePanelThreshold: number; maxVisibleProducts: number };
  },
};
