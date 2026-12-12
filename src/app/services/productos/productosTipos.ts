/**
 * Contratos de datos de productos, categorías, tipos, precios y media. Solo tipos.
 */

import type { ImagenCategoriaConfig, ImagenSubcategoriaConfig } from '../../utils/imagenCategoria';
import type { ImagenCardConfig } from '../../utils/imagenCard';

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
