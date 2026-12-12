/**
 * Consultas del catálogo que ve el comprador (home, /productos y detalle).
 */

import type { BackendCategoria, BackendProducto, FiltrosProductos } from './productosTipos';
import { apiFetchPublic } from '../api';
import { getCategoriaId, getCategoriaPadreId, mapProducto } from './productosMapeo';
import type { Product as ComponentProduct } from '../../../types/components';

/** Consultas del catálogo. */
export const productosCatalogoApi = {
  /**
   * Lista productos con filtros opcionales
   * Endpoint: GET /api/productos/listar (público).
   * Respuesta: BackendProducto[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: NO EXISTE consumidor directo fuera de este service.
   */
  async listarProductos(filtros: FiltrosProductos = {}): Promise<BackendProducto[]> {
    const params = new URLSearchParams();
    if (filtros.categoria) params.set('categoria', filtros.categoria);
    if (filtros.tipo) params.set('tipo', filtros.tipo);
    if (filtros.estadoCatalogo) params.set('estadoCatalogo', filtros.estadoCatalogo);
    if (typeof filtros.destacado === 'boolean') params.set('destacado', String(filtros.destacado));

    const query = params.toString() ? `?${params.toString()}` : '';
    const resp = await apiFetchPublic(`/api/productos/listar${query}`);
    return (resp?.data ?? []) as BackendProducto[];
  },

  /**
   * Endpoint: GET /api/productos/catalogo (público).
   * Respuesta: BackendProducto[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: NO EXISTE consumidor directo fuera de este service.
   */
  async listarCatalogoPublico(filtros: Pick<FiltrosProductos, 'categoria' | 'destacado'> = {}): Promise<BackendProducto[]> {
    const params = new URLSearchParams();
    if (filtros.categoria) params.set('categoria', filtros.categoria);
    if (typeof filtros.destacado === 'boolean') params.set('destacado', String(filtros.destacado));
    const query = params.toString() ? `?${params.toString()}` : '';
    const resp = await apiFetchPublic(`/api/productos/catalogo${query}`);
    return (resp?.data ?? []) as BackendProducto[];
  },

  /**
   * Endpoint: GET /api/productos/detalle/{id} (público).
   * Respuesta: BackendProducto. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/producto/DetalleProducto, providers/CartProvider.
   */
  async obtenerProductoPublico(id: string): Promise<BackendProducto> {
    const resp = await apiFetchPublic(`/api/productos/detalle/${id}`, { method: 'GET' });
    return resp?.data as BackendProducto;
  },

  /**
   * Ids de las categorías (y de sus ancestros) que tienen al menos un producto destacado activo.
   * El Home solo muestra las categorías que estén en este conjunto.
   * Endpoint: GET /api/productos/catalogo?destacado=true (vía listarCatalogoPublico).
   * Respuesta: Set de IDs de categoría y ancestros. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: NO EXISTE consumidor directo fuera de este service.
   */
  async listarIdsCategoriasConDestacados(categorias: BackendCategoria[]): Promise<Set<string>> {
    const destacados = await productosCatalogoApi.listarCatalogoPublico({ destacado: true });
    const porId = new Map(categorias.map((c) => [getCategoriaId(c), c]));
    const refId = (ref: BackendCategoria | string | null | undefined): string => {
      if (!ref) return '';
      return typeof ref === 'string' ? ref : String(ref.iud || ref._id || ref.id || '');
    };

    const ids = new Set<string>();
    destacados
      .filter((producto) => producto.estadoProducto !== false)
      .forEach((producto) => {
        // En los productos de venta la categoría/subcategoría vive en la relación (igual que en mapProducto).
        const relacion = producto.productoVentaRelacion;
        [relacion?.categoria, relacion?.subcategoria, producto.categoria, producto.subcategoria].forEach((ref) => {
          let id = refId(ref);
          let cat = id ? (porId.get(id) ?? (typeof ref === 'object' ? ref ?? undefined : undefined)) : undefined;
          while (id && !ids.has(id)) {
            ids.add(id);
            id = cat ? (getCategoriaPadreId(cat) ?? '') : '';
            cat = id ? porId.get(id) : undefined;
          }
        });
      });
    return ids;
  },

  /**
   * Lista productos mapeados directamente a ComponentProduct
   * Endpoint: GET /api/productos/catalogo (vía listarCatalogoPublico).
   * Respuesta: ComponentProduct[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/home/hooks/useHome.
   */
  async listarParaHome(categoriaId?: string): Promise<ComponentProduct[]> {
    const productos = await productosCatalogoApi.listarCatalogoPublico({
      categoria: categoriaId,
      destacado: true,
    });
    return productos.map(mapProducto);
  },

  /**
   * Catálogo público (/productos) con filtro opcional por categoría.
   * Endpoint: GET /api/productos/catalogo (vía listarCatalogoPublico).
   * Respuesta: ComponentProduct[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/productos/Productos.
   */
  async listarParaCatalogo(categoriaId?: string, { soloDestacados = true }: { soloDestacados?: boolean } = {}): Promise<ComponentProduct[]> {
    const productos = await productosCatalogoApi.listarCatalogoPublico({
      categoria: categoriaId,
      destacado: !categoriaId && soloDestacados ? true : undefined,
    });
    return productos
      .filter((p) => p.estadoProducto !== false)
      .map(mapProducto);
  },

  /**
   * Consolida productos de una categoría padre y sus subcategorías sin duplicados.
   * Endpoint: GET /api/productos/catalogo, una petición en paralelo por categoría.
   * Respuesta: ComponentProduct[] sin duplicados. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: presentation/pages/productos/Productos.
   */
  async listarParaCatalogoCategorias(categoriaIds: string[]): Promise<ComponentProduct[]> {
    const ids = Array.from(new Set(categoriaIds.map(String).filter(Boolean)));
    if (!ids.length) return productosCatalogoApi.listarParaCatalogo();

    const grupos = await Promise.all(ids.map((categoria) =>
      productosCatalogoApi.listarParaCatalogo(categoria)
    ));
    const unicos = new Map<string, ComponentProduct>();
    grupos.flat().forEach((producto) => {
      unicos.set(String(producto.id), producto);
    });
    return Array.from(unicos.values());
  },
};
