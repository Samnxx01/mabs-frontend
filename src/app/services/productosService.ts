import { apiFetch, apiFetchPublic } from './api';
import type { Product as ComponentProduct } from '../../types/components';
import type { ImagenCardConfig } from '../utils/imagenCard';
import type {
  ImagenCategoriaConfig,
  ImagenCategoriasGlobal,
  ImagenConfig,
  ImagenEntidad,
  ImagenSubcategoriaConfig,
} from '../utils/imagenCategoria';

// ── Tipos del backend ──────────────────────────────────────────────────────

export interface CategoriaMedia {
  _id?: string;
  iud?: string;
  tipo: 'image' | 'video';
  url: string;
  duracionSegundos?: number | null;
  mimetype?: string;
}

export interface BackendCategoria {
  _id?: string;
  iud?: string;
  id?: string;
  nombre: string;
  descripcion?: string;
  nivel: number;
  tipoCategoria?: 'PADRE' | 'SUBCATEGORIA';
  padre?: string | BackendCategoria | null;
  estado: boolean;
  media?: CategoriaMedia | null;
  /** Override del tamaño de imagen: categoría (alto/ancho/ajuste) o subcategoría (diámetro). null/ausente = global. */
  imagenCard?: Partial<ImagenCategoriaConfig> & Partial<ImagenSubcategoriaConfig> | null;
}

export interface BackendTipoProducto {
  afectaInventario?: boolean;
  _id?: string;
  iud?: string;
  id?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  base?: boolean;
}

export interface CategoriaPayload {
  nombre: string;
  descripcion?: string;
  padre?: string | null;
}

export interface TipoProductoPayload {
  afectaInventario?: boolean;
  nombre: string;
  codigo?: string;
  descripcion?: string;
}

export interface BackendPrecioDetalle {
  precioBase: number;
  descuentoMonto: number;
  porcentajeDescuento: number;
  precioConDescuento: number;
  totalImpuestos: number;
  totalImpuestosAdicionados: number;
  precioFinal: number;
  precioOriginalFinal: number;
  detalleImpuestos: Array<{
    reglaContableId?: string | null;
    codigo: string;
    nombre?: string;
    tipo?: string;
    tarifa: number;
    montoFijo: number;
    baseCalculo: string;
    impuestoIncluido: boolean;
    chargeIndicator: boolean;
    base: number;
    valor: number;
    codigoDian?: string;
  }>;
}

export interface BackendProducto {
  _id?: string;
  iud?: string;
  id?: string;
  sku?: string;
  codigoBarras?: string;
  /** Formato para impresion/escaneo resuelto por el backend (EAN13 o CODE128). */
  formatoCodigoBarras?: 'EAN13' | 'CODE128' | null;
  /** Indica si el codigo actual es escaneable con pistola laser. */
  codigoBarrasEscaneable?: boolean;
  nombre: string;
  descripcion?: string;
  descripcionCorta?: string;
  precio: number;
  precioFinal?: number;
  precioOriginalFinal?: number;
  precioDetalle?: BackendPrecioDetalle;
  moneda: string;
  tipo: string;
  categoria?: BackendCategoria | string | null;
  subcategoria?: BackendCategoria | string | null;
  unidadMedida?: string;
  stockMinimo?: number;
  fechaVencimiento?: string | null;
  peso?: number | null;
  imagenes?: string[];
  estadoCatalogo: string;
  estadoProducto: boolean;
  productoVentaRelacionId?: string | null;
  /** Override del tamaño de imagen en la tarjeta (null = hereda el global). */
  imagenCard?: ImagenCardConfig | null;
  productoVentaRelacion?: {
    _id?: string;
    iud?: string;
    imagenCard?: ImagenCardConfig | null;
    productoVentaId: string;
    productoOrigenId: string | BackendProducto;
    productoOrigen?: BackendProducto | string | null;
    manejaVentas: boolean;
    destacado?: boolean;
    afectaInventario?: boolean;
    nombre?: string;
    descripcion?: string;
    descripcionCorta?: string;
    precio?: number;
    precioFinal?: number;
    precioOriginalFinal?: number;
    precioDetalle?: BackendPrecioDetalle;
    moneda?: string;
    monedaId?: string | null;
    tipo?: string;
    categoria?: BackendCategoria | string | null;
    subcategoria?: BackendCategoria | string | null;
    unidadMedida?: string;
    stockMinimo?: number;
    imagenes?: string[];
    cantidadColoresRender?: number;
    coloresPermitidos?: Array<{ nombre?: string; valor: string }>;
    reglasContables?: Array<{ codigo: string; aplica?: boolean; reglaContableId?: string | null }>;
    reglasVentas?: Array<{ codigo: string; aplica?: boolean; reglaVentaId?: string | null; valor?: number; comportamiento?: string | null }>;
    media?: ProductoVentaMedia[];
    estado: boolean;
  } | null;
}

export interface StockDisponiblePorBodega {
  bodega: string;
  cantidadDisponible: number;
  costoPromedioUnitario: number;
}

export interface ProductoConStock extends BackendProducto {
  stockDisponible: {
    total: number;
    porBodega: StockDisponiblePorBodega[];
  };
}

export interface ProductoVentaMedia {
  _id?: string;
  iud?: string;
  tipo: 'image' | 'video';
  nombreDocumento: string;
  mimetype: string;
  size: number;
  duracionSegundos?: number | null;
  principal: boolean;
  url: string;
}

// ── Mapeo backend → ComponentProduct (para ProductCard) ───────────────────

const PLACEHOLDER = 'https://placehold.co/400x320/f3f4f6/a3a3a3?text=Producto';

export function getCategoriaId(cat: BackendCategoria, index = 0): string {
  return String(cat.iud || cat._id || cat.id || `cat-${index}`);
}

export function getCategoriaPadreId(cat: BackendCategoria): string | null {
  const padre = cat.padre;
  if (!padre) return null;
  if (typeof padre === 'string') return padre;
  return String(padre.iud || padre._id || padre.id || '').trim() || null;
}

export function esCategoriaPadre(cat: BackendCategoria): boolean {
  return cat.tipoCategoria === 'PADRE' || Number(cat.nivel) === 1;
}

export function esSubcategoriaDe(cat: BackendCategoria, categoriaPadreId: string): boolean {
  return (cat.tipoCategoria === 'SUBCATEGORIA' || Number(cat.nivel) === 2)
    && getCategoriaPadreId(cat) === String(categoriaPadreId || '');
}

/** Resuelve query ?categoria= (id o nombre legado) al ObjectId de categoría. */
export function resolverCategoriaDesdeQuery(
  param: string | null | undefined,
  categorias: BackendCategoria[]
): string | undefined {
  const raw = String(param || '').trim();
  if (!raw) return undefined;

  const byId = categorias.find((c) => getCategoriaId(c) === raw);
  if (byId) return getCategoriaId(byId);

  const norm = raw.toLowerCase();
  const byName = categorias.find(
    (c) => String(c.nombre || '').toLowerCase() === norm
      || String(c.nombre || '').toLowerCase().replace(/\s+/g, '-') === norm
  );
  return byName ? getCategoriaId(byName) : raw;
}
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const mediaSrc = (url: string): string => {
  const value = String(url || '').trim();
  if (!value || value.startsWith('http') || value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (!value.startsWith('/api') || !API_BASE_URL.startsWith('http')) return value;
  return `${API_BASE_URL.replace(/\/api\/?$/, '')}${value}`;
};

export const mapCategoriaConMediaUrl = (cat: BackendCategoria): BackendCategoria => {
  if (!cat.media?.url) return cat;
  return {
    ...cat,
    media: {
      ...cat.media,
      url: mediaSrc(cat.media.url),
    },
  };
};

export function getProductoVentaRelacionId(producto: BackendProducto | null | undefined): string {
  const resolveId = (value: unknown): string => {
    if (value == null) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'object') {
      const row = value as { iud?: unknown; _id?: unknown; id?: unknown };
      return resolveId(row.iud ?? row._id ?? row.id);
    }
    return '';
  };

  const direct = resolveId(producto?.productoVentaRelacionId);
  if (direct) return direct;

  const relacion = producto?.productoVentaRelacion;
  if (!relacion) return '';
  if (typeof relacion === 'string') return relacion.trim();
  return resolveId(relacion.iud ?? relacion._id ?? relacion.id);
}

export function getProductoDescripcionCompleta(p: BackendProducto): string {
  const relacion = p.productoVentaRelacion;
  return String(
    p.descripcion
    || relacion?.descripcion
    || p.descripcionCorta
    || relacion?.descripcionCorta
    || '',
  ).trim();
}

export function mapProducto(p: BackendProducto): ComponentProduct {
  const relacion = p.productoVentaRelacion;
  const subcategoriaRelacion = relacion?.subcategoria ?? p.subcategoria;
  const nombreSubcategoria = typeof subcategoriaRelacion === 'object' && subcategoriaRelacion !== null
    ? subcategoriaRelacion.nombre
    : '';
  // Si la relación de venta no tiene descripción, se usa la del producto de origen (cuando viene poblado).
  const origen = relacion?.productoOrigen;
  const descripcionOrigen = typeof origen === 'object' && origen !== null
    ? String(origen.descripcionCorta || origen.descripcion || '').trim()
    : '';
  const imagenesRelacion = Array.isArray(relacion?.imagenes) ? relacion.imagenes : [];
  const imagenesProducto = Array.isArray(p.imagenes) ? p.imagenes : [];
  const precioOriginal = Number(relacion?.precio ?? p.precio ?? 0);
  const precioDetalle = p.precioDetalle ?? relacion?.precioDetalle;
  const precioFinalBackend = p.precioFinal ?? relacion?.precioFinal;
  const precioOriginalFinalBackend = p.precioOriginalFinal ?? relacion?.precioOriginalFinal;
  const tienePrecioFinalBackend = precioFinalBackend !== undefined
    && precioFinalBackend !== null
    && Number.isFinite(Number(precioFinalBackend));
  const reglaDescuento = (relacion?.reglasVentas || []).find((regla) => {
    const comportamiento = String(regla.comportamiento || '').toUpperCase();
    const codigo = String(regla.codigo || '').toUpperCase();
    return regla.aplica !== false && (
      comportamiento === 'DESCUENTO_PORCENTAJE' ||
      comportamiento === 'DESCUENTO_FIJO' ||
      (!comportamiento && codigo.startsWith('DESCUENTO'))
    );
  });
  const valorDescuento = Math.max(0, Number(reglaDescuento?.valor || 0));
  const esPorcentaje = String(reglaDescuento?.comportamiento || '').toUpperCase() === 'DESCUENTO_PORCENTAJE';
  const descuentoMontoLegacy = reglaDescuento
    ? Math.min(precioOriginal, esPorcentaje ? precioOriginal * valorDescuento / 100 : valorDescuento)
    : 0;
  const descuentoMonto = tienePrecioFinalBackend
    ? Math.max(0, Number(precioDetalle?.descuentoMonto || 0))
    : descuentoMontoLegacy;
  const porcentajeDescuento = tienePrecioFinalBackend
    ? Math.max(0, Number(precioDetalle?.porcentajeDescuento || 0))
    : precioOriginal > 0 && descuentoMonto > 0
      ? Math.round((descuentoMonto / precioOriginal) * 10000) / 100
      : 0;
  const precioMostrar = tienePrecioFinalBackend
    ? Math.max(0, Number(precioFinalBackend))
    : Math.max(0, precioOriginal - descuentoMonto);
  const precioOriginalMostrar = tienePrecioFinalBackend
    ? Math.max(0, Number(precioOriginalFinalBackend ?? precioDetalle?.precioOriginalFinal ?? precioOriginal))
    : precioOriginal;

  return {
    id: String(p.iud || p._id || p.id || ''),
    name: relacion?.nombre || p.nombre,
    description: relacion?.descripcionCorta || relacion?.descripcion || p.descripcionCorta || p.descripcion
      || descripcionOrigen || '',
    price: precioMostrar,
    originalPrice: descuentoMonto > 0 ? precioOriginalMostrar : undefined,
    discount: porcentajeDescuento > 0 ? porcentajeDescuento : undefined,
    image: imagenesRelacion[0] ? mediaSrc(imagenesRelacion[0]) : imagenesProducto[0] ? mediaSrc(imagenesProducto[0]) : PLACEHOLDER,
    category: nombreSubcategoria,
    imagenCard: p.imagenCard ?? relacion?.imagenCard ?? null,
  };
}

// ── Servicio ───────────────────────────────────────────────────────────────

export interface ProductoCatalogoLimites {
  nombreMax: number;
  descripcionMax: number;
  descripcionCortaMax: number;
  miniCartSidePanelThreshold: number;
  miniCartMaxProductos: number;
  /** Máximo de imágenes por producto de venta. */
  imagenesMaxPorProducto: number;
}

export interface BackendProductoActualizado extends BackendProducto {
  cambiosReglasVentas?: Array<{
    codigo: string;
    valorAnterior: number | null;
    valorNuevo: number;
  }>;
  sincronizarCarritoRecomendado?: boolean;
}

export interface ProductoPrecioHistorialItem {
  iud?: string;
  productoId: string;
  sku: string;
  precioAnterior: number;
  precioNuevo: number;
  moneda: string;
  usuarioId?: { correo?: string; nombre_cliente?: string } | string | null;
  ipOrigen?: string | null;
  fechaEjecucion: string;
}

export interface FiltrosProductos {
  categoria?: string;
  tipo?: string;
  estadoCatalogo?: string;
  destacado?: boolean;
  resumenInventario?: boolean;
}

export interface AdminProductoPayload {
  nombre: string;
  sku?: string;
  /** Codigo de barras manual (8-14 alfanumerico). Si se omite, el backend lo genera. */
  codigoBarras?: string;
  /** Alias de codigoBarras en el payload. */
  codigo?: string;
  descripcion?: string;
  descripcionCorta?: string;
  precio: number;
  moneda: string;
  monedaId?: string | null;
  tipo: string;
  categoria?: string | null;
  subcategoria?: string | null;
  unidadMedida?: string;
  stockMinimo?: number;
  fechaVencimiento?: string | null;
  peso?: number | null;
  imagenes?: string[];
  estadoCatalogo?: string;
  /** Publicar/despublicar: el backend cambia solo la relación de ventas y no el producto de inventario. */
  soloRelacionVenta?: boolean;
  productoOrigenId?: string | null;
  manejaVentas?: boolean;
  destacado?: boolean;
  afectaInventario?: boolean;
  cantidadColoresRender?: number;
  coloresPermitidos?: Array<{ nombre?: string; valor: string }>;
  reglasContables?: Array<{ codigo: string; aplica?: boolean; reglaContableId?: string | null }>;
  reglasVentas?: Array<{ codigo: string; aplica?: boolean; reglaVentaId?: string | null; valor?: number; comportamiento?: string | null }>;
}

const productosService = {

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
   * Endpoint: GET /api/productos/admin/ventas/listar.
   * Respuesta: BackendProducto[]. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: hooks/useGestionProductos, presentation/pages/admin/components/hooks/useVentaManualModal, services/dashboardVentaService.
   */
  async listarProductosVentasAdmin(): Promise<BackendProducto[]> {
    const resp = await apiFetch('/api/productos/admin/ventas/listar', { method: 'GET' });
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

  /**
   * Ids de las categorías (y de sus ancestros) que tienen al menos un producto destacado activo.
   * El Home solo muestra las categorías que estén en este conjunto.
   * Endpoint: GET /api/productos/catalogo?destacado=true (vía listarCatalogoPublico).
   * Respuesta: Set de IDs de categoría y ancestros. Errores: propaga el error del cliente HTTP. Sin caché.
   * Usado por: NO EXISTE consumidor directo fuera de este service.
   */
  async listarIdsCategoriasConDestacados(categorias: BackendCategoria[]): Promise<Set<string>> {
    const destacados = await productosService.listarCatalogoPublico({ destacado: true });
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
    const productos = await productosService.listarCatalogoPublico({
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
    const productos = await productosService.listarCatalogoPublico({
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
    if (!ids.length) return productosService.listarParaCatalogo();

    const grupos = await Promise.all(ids.map((categoria) =>
      productosService.listarParaCatalogo(categoria)
    ));
    const unicos = new Map<string, ComponentProduct>();
    grupos.flat().forEach((producto) => {
      unicos.set(String(producto.id), producto);
    });
    return Array.from(unicos.values());
  },
};

export default productosService;
