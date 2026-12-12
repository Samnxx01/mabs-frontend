/**
 * Fachada del módulo de productos. Solo compone el servicio público a partir de sus partes y reexporta tipos y
 * utilidades, para que los consumidores sigan importando desde aquí:
 * - productos/productosTipos: contratos del backend.
 * - productos/productosMapeo: utilidades puras (ids de categoría, URLs de media y mapeo a la tarjeta).
 * - productos/categoriasApi: categorías y tipos de producto.
 * - productos/productosCatalogoApi: consultas del catálogo público (home y /productos).
 * - productos/productosAdminApi: gestión administrativa de productos, media, Excel y códigos de barras.
 * - productos/productosConfigApi: parametrización del catálogo (límites, tamaños de imagen y mini carrito).
 * Los miembros se declaran uno a uno (sin `...`) porque el manifiesto de endpoints por vista los sigue por nombre.
 */

import { categoriasApi } from './productos/categoriasApi';
import { productosCatalogoApi } from './productos/productosCatalogoApi';
import { productosAdminApi } from './productos/productosAdminApi';
import { productosConfigApi } from './productos/productosConfigApi';

export type * from './productos/productosTipos';
export { getCategoriaId, getCategoriaPadreId, esCategoriaPadre, esSubcategoriaDe, resolverCategoriaDesdeQuery, mapCategoriaConMediaUrl, getProductoVentaRelacionId, getProductoDescripcionCompleta, mapProducto } from './productos/productosMapeo';

/**
 * API pública de productos: mismas funciones de siempre, delegadas a la parte que las implementa.
 */
const productosService = {
  listarCategorias: categoriasApi.listarCategorias,
  subirMediaCategoria: categoriasApi.subirMediaCategoria,
  listarTiposProducto: categoriasApi.listarTiposProducto,
  crearCategoria: categoriasApi.crearCategoria,
  actualizarCategoria: categoriasApi.actualizarCategoria,
  eliminarCategoria: categoriasApi.eliminarCategoria,
  crearTipoProducto: categoriasApi.crearTipoProducto,
  actualizarTipoProducto: categoriasApi.actualizarTipoProducto,
  eliminarTipoProducto: categoriasApi.eliminarTipoProducto,
  listarProductos: productosCatalogoApi.listarProductos,
  listarProductosAdmin: productosAdminApi.listarProductosAdmin,
  listarCatalogoPublico: productosCatalogoApi.listarCatalogoPublico,
  listarProductosVentasAdmin: productosAdminApi.listarProductosVentasAdmin,
  obtenerProductoPublico: productosCatalogoApi.obtenerProductoPublico,
  obtenerProductoAdmin: productosAdminApi.obtenerProductoAdmin,
  buscarProductoPorCodigoBarras: productosAdminApi.buscarProductoPorCodigoBarras,
  crearProductoAdmin: productosAdminApi.crearProductoAdmin,
  actualizarProductoAdmin: productosAdminApi.actualizarProductoAdmin,
  actualizarAfectaInventarioMasivo: productosAdminApi.actualizarAfectaInventarioMasivo,
  actualizarTipoMasivo: productosAdminApi.actualizarTipoMasivo,
  obtenerHistorialPrecioProducto: productosAdminApi.obtenerHistorialPrecioProducto,
  obtenerLimitesCatalogo: productosConfigApi.obtenerLimitesCatalogo,
  actualizarLimitesCatalogo: productosConfigApi.actualizarLimitesCatalogo,
  obtenerImagenCategoriasPublico: productosConfigApi.obtenerImagenCategoriasPublico,
  actualizarImagenCategoria: productosConfigApi.actualizarImagenCategoria,
  obtenerImagenCardPublico: productosConfigApi.obtenerImagenCardPublico,
  actualizarImagenCard: productosConfigApi.actualizarImagenCard,
  obtenerMiniCartConfigPublico: productosConfigApi.obtenerMiniCartConfigPublico,
  subirMediaProductoVenta: productosAdminApi.subirMediaProductoVenta,
  eliminarMediaProductoVenta: productosAdminApi.eliminarMediaProductoVenta,
  desactivarProductoAdmin: productosAdminApi.desactivarProductoAdmin,
  eliminarProductoAdmin: productosAdminApi.eliminarProductoAdmin,
  exportarProductosExcel: productosAdminApi.exportarProductosExcel,
  importarProductosExcel: productosAdminApi.importarProductosExcel,
  listarCodigosBarrasRegistrados: productosAdminApi.listarCodigosBarrasRegistrados,
  eliminarCodigoBarrasAdmin: productosAdminApi.eliminarCodigoBarrasAdmin,
  listarIdsCategoriasConDestacados: productosCatalogoApi.listarIdsCategoriasConDestacados,
  listarParaHome: productosCatalogoApi.listarParaHome,
  listarParaCatalogo: productosCatalogoApi.listarParaCatalogo,
  listarParaCatalogoCategorias: productosCatalogoApi.listarParaCatalogoCategorias,
};

export default productosService;
