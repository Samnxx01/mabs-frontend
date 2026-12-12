/**
 * Contratos de stock, kardex, movimientos, bodegas y comprobantes de entrada. Solo tipos.
 */

import type { InventarioTipoMovimiento } from './inventarioCatalogosTipos';
import type { MetodoValuacion } from './inventarioConfigTipos';

export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'REVERSA';

/** Código de causal parametrizada (ajustes/causales) usada como motivo en kardex. */
export type MotivoMovimiento = string;

export interface InventarioMotivoMovimiento {
  codigo: string;
  nombre: string;
  descripcion?: string;
  tipoMovimientoId?: InventarioTipoMovimiento | string | null;
  tipoMovimiento?: InventarioTipoMovimiento | null;
  tipoMovimientoReferenciaId?: string | null;
}

export interface DocumentoRelacionado {
  tipo: string;
  numero: string;
  idExterno?: string | null;
}

export interface UbicacionInventario {
  pasillo?: string | null;
  estante?: string | null;
  nivel?: string | null;
  descripcion?: string;
}

export interface ReporteKardexEntradaLinea {
  sku: string;
  nombreProducto?: string | null;
  proveedor?: { id?: string | null; nombre?: string | null; nit?: string | null } | null;
  bodega: string;
  movimientoKardexId?: string | null;
  movimientoLedgerId?: string | null;
  estadoKardex?: 'CONFIRMADO' | 'NO_CONFIRMADO';
  movimiento?: {
    tipoMovimiento?: string;
    tipoMovimientoConfig?: { codigo?: string; nombre?: string } | null;
    motivo?: string;
    cantidad?: number;
    costoUnitario?: number;
    costoTotal?: number;
    metodoValuacionAplicado?: string;
    documentoRelacionado?: { tipo?: string; numero?: string } | null;
    saldoBodega?: { cantidadAnterior?: number; cantidadPosterior?: number } | null;
    registradoEn?: string | null;
  } | null;
  saldo?: {
    cantidadDisponible?: number;
    costoPromedioUnitario?: number;
    precioComprobanteEntrada?: number;
    actualizadoEn?: string | null;
  } | null;
}

export interface InventarioSaldo {
  _id?: string;
  sku: string;
  bodega: string;
  ubicacion?: UbicacionInventario;
  cantidadDisponible: number;
  costoPromedioUnitario: number;
  lotesFifo?: Array<{
    movimientoId: string;
    fecha: string;
    cantidad: number;
    costoUnitario: number;
  }>;
}

export interface InventarioMovimiento {
  /** Kardex paginado: el backend no puede garantizar el saldo de este movimiento. */
  saldoBodegaNoGarantizado?: boolean;
  _id: string;
  sku: string;
  /** Nombre del producto en catálogo, resuelto por SKU en el backend. Vacío si el SKU no existe. */
  nombreProducto?: string;
  /** Proveedor del movimiento. Solo entradas por comprobante de compra; el resto queda vacío. */
  proveedorId?: string | null;
  proveedorNombre?: string;
  proveedorNit?: string;
  numeroOrdenProveedor?: string | null;
  tipoMovimiento: TipoMovimiento;
  tipoMovimientoConfigId?: InventarioTipoMovimiento | string | null;
  motivo: MotivoMovimiento;
  cantidad: number;
  costoUnitario: number;
  costoTotal: number;
  metodoValuacionAplicado: MetodoValuacion;
  bodega: string;
  ubicacion?: UbicacionInventario;
  documentoRelacionado: DocumentoRelacionado;
  saldoBodega?: {
    cantidadAnterior: number;
    cantidadPosterior: number;
    valorInicial?: number | null;
    valorActual?: number | null;
  } | null;
  auditoriaRelacion?: {
    origenColeccion?: string | null;
    origenId?: string | null;
    estadoRelacion?: 'NO_CONFIRMADO' | 'CONFIRMADO';
    confirmadoEn?: string | null;
  };
  referenciaMovimientoOriginal?: string | null;
  esReversion: boolean;
  hashPrevio?: string | null;
  hashIntegridad: string;
  createdAt?: string;
  updatedAt?: string;
  auditoria?: {
    usuarioId?: string | null;
    timestamp?: string;
    ipOrigen?: string;
    usuarioNombre?: string | null;
    usuarioCorreo?: string | null;
  };
}

export interface MovimientoPayload {
  sku: string;
  tipoMovimientoConfigId?: string | null;
  bodega: string;
  cantidad: number;
  costoUnitario?: number;
  motivo?: MotivoMovimiento;
  ubicacion?: UbicacionInventario;
  documentoRelacionado: DocumentoRelacionado;
  omitirControlDuplicado?: boolean;
}

export interface BodegaInventario {
  _id?: string;
  iud?: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  ubicaciones?: Array<UbicacionInventario & { _id?: string }>;
  departamentoId?: string;
  ciudadId?: string;
  departamentoNombre?: string;
  ciudadNombre?: string;
  municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
}

export interface ComprobanteEntradaAjusteItem {
  lineaKey?: string;
  ordenItemIndex?: number | null;
  sku: string;
  nombreProducto?: string | null;
  bodega: string;
  cantidadRecibida: number;
  costoUnitario: number;
  /** Subtotal alineado con la línea OC (proporcional); evita deriva por redondeo unitario. */
  subtotal?: number;
  desglose?: {
    precioUnitarioOrden: number;
    subtotalBruto: number;
    descuento: number;
    baseGravable: number;
    impuestoPorcentaje: number;
    iva: number;
    total: number;
  } | null;
  disponibleKardex?: number;
  costoPromedioKardex?: number;
  movimientoKardexId?: string | null;
  movimientoLedgerId?: string | null;
  estadoKardex?: 'CONFIRMADO' | 'NO_CONFIRMADO';
  puedeSalida?: boolean;
}

export interface ComprobanteEntradaAjuste {
  recepcionId: string;
  numeroRecepcion: string;
  estado?: string;
  documentoSoporteId?: string | null;
  documentoSoporte?: { tipo: string; numero: string };
  ordenCompraId?: string | null;
  numeroOrden?: string | null;
  proveedorNombre?: string | null;
  proveedorNit?: string | null;
  bodega: string | null;
  bodegas: string[];
  items: ComprobanteEntradaAjusteItem[];
  createdAt?: string;
  tieneLineasSalida?: boolean;
  puedeSalidaComprobante?: boolean;
}

export interface ComprobanteEntradaDetalle {
  recepcionId: string;
  numeroRecepcion: string;
  estado: string;
  documentoSoporte: { tipo: string; numero: string };
  comprobanteContable?: {
    tipo?: string;
    numero?: string;
    documentoSoporteId?: string | null;
    confirmadoEn?: string | null;
    confirmadoPor?: string | null;
    usuario?: { correo?: string; nombre?: string } | null;
  } | null;
  reporteKardex?: ReporteKardexEntradaLinea[];
  orden: {
    _id: string;
    numeroOrden: string;
    estado: string;
    proveedor?: { nombre?: string; nit?: string } | null;
  } | null;
  items: ComprobanteEntradaAjusteItem[];
  desglose?: {
    subtotalBruto: number;
    descuento: number;
    baseGravable: number;
    iva: number;
    total: number;
  };
  createdAt?: string;
  updatedAt?: string;
  puedeSalidaComprobante?: boolean;
}

export interface InventarioValorHistoricoEntry {
  movimientoId?: string;
  fecha?: string;
  tipoMovimiento?: string;
  documentoTipo?: string | null;
  documentoNumero?: string | null;
  valorAnterior: number;
  valorPosterior: number;
  cantidadAnterior?: number;
  cantidadPosterior?: number;
  esPrimerRegistro?: boolean;
}

/** Opción del filtro «Proveedor» de la tabla de stock. `SIN_PROVEEDOR` agrupa lo no atribuible. */
export interface ProveedorStockOpcion {
  proveedorId: string;
  proveedorNombre: string;
  proveedorNit: string;
}

export interface StockActualItem {
  sku: string;
  /** Nombre del producto en catálogo, resuelto por SKU en el backend. Vacío si el SKU no existe. */
  nombreProducto?: string;
  /**
   * Proveedor dueño de estas unidades. El backend parte cada SKU+bodega en una fila por proveedor
   * usando los lotes FIFO vigentes, así que `cantidadDisponible` y los valores son de ese proveedor.
   * `null` = unidades sin cadena a una orden de compra (ajustes, traslados, carga inicial).
   */
  proveedorId?: string | null;
  proveedorNombre?: string;
  proveedorNit?: string;
  /** Órdenes de compra que aportaron estas unidades. */
  proveedorOrdenes?: string[];
  bodega: string;
  ubicacion?: UbicacionInventario;
  cantidadDisponible: number;
  costoPromedioUnitario: number;
  /** Valor vigente del lote a costo de compra, incluyendo IVA. */
  valorConIva?: number;
  /** Valor vigente del lote a costo de compra, descontando el IVA histórico. */
  valorSinIva?: number;
  /** IVA incluido en la valorización vigente. */
  valorIva?: number;
  valorTotal?: number;
  /** Valor del primer registro kardex (referencia histórica). */
  valorInicial?: number;
  /** Valor inventario actual (costo). */
  valorActual?: number;
  valorPrimerRegistro?: {
    movimientoId?: string;
    valor?: number;
    cantidad?: number;
    costoUnitario?: number;
    fecha?: string;
    documentoTipo?: string | null;
    documentoNumero?: string | null;
  } | null;
  historicoValores?: InventarioValorHistoricoEntry[];
}
