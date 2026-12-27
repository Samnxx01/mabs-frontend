/**
 * Contratos de datos del carrito, el pago, los pedidos aprobados y sus auditorías. Solo tipos.
 */

import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';
import type { ConciliacionCobro } from '@/app/services/pagos/conciliacionPago';

// ── Tipos del backend ──────────────────────────────────────────────────────

export interface BackendCartItem {
  _id: string;
  iud?: string;
  productoId: string;
  sku: string;
  nombre: string;
  tipo: string;
  precioUnitario: number;
  precioActual: number;
  precioFinalUnitario?: number;
  cantidad: number;
  colorPantone?: string | null;
  colorNombre?: string | null;
  colorHex?: string | null;
  descuentoItem: { tipo: 'PORCENTAJE' | 'FIJO' | 'NINGUNO'; valor: number };
  subtotalBruto: number;
  subtotalNeto: number;
  baseImponible?: number;
  totalImpuestos?: number;
  totalConImpuestos?: number;
  detalleImpuestos?: BackendCartTaxDetail[];
  stockDisponible: number;
  stockSuficiente: boolean;
  /** Límite de unidades por compra parametrizado en las reglas de venta del producto (LIMITE_CANTIDAD). null = sin límite. */
  cantidadMaxima?: number | null;
}

export interface DescuentoCodigo {
  tipo: 'PORCENTAJE' | 'FIJO';
  valor: number;
  descripcion: string;
}

export interface BackendCartTaxDetail {
  codigo: string;
  nombre: string;
  tipo: string;
  tarifa: number;
  montoFijo: number;
  baseCalculo: string;
  base: number;
  valor: number;
  codigoDian?: string;
}

export interface BackendCart {
  _id: string;
  iud?: string;
  items: BackendCartItem[];
  codigoDescuentoAplicado?: string;
  descuentoCodigo?: DescuentoCodigo;
  subtotal: number;
  totalDescuentoCodigo: number;
  totalImpuestos?: number;
  detalleImpuestos?: BackendCartTaxDetail[];
  total: number;
  estado: 'ACTIVO' | 'ABANDONADO' | 'COMPLETADO' | 'CANCELADO' | 'PENDIENTE_PAGO';
  estadoVentaReferencia?: 'PENDIENTE' | 'CONFIRMADO' | 'CANCELADO' | null;
  moneda: string;
  monedaId?: string | null;
  terceroId?: string | null;
  datosFacturacion?: DatosFacturacionInvitado | null;
}

export interface CartAlerta {
  sku: string;
  tipo: 'PRECIO_CAMBIADO' | 'STOCK_INSUFICIENTE';
  mensaje: string;
}

export interface CheckoutResult {
  wompiCheckoutUrl: string;
  reference: string;
  auditoriaId?: string;
  ventaReferencia?: string;
  facturaId?: string;
  total?: number;
  carrito: BackendCart;
  resumen?: {
    items: number;
    subtotal: number;
    descuento: number;
    impuestos?: number;
    total: number;
    moneda: string;
    amount_in_cents: number;
  };
}

export interface VentaReferenciaAdmin {
  detalleVenta?: {
    unidades: number;
    items: { nombre: string; sku: string; cantidad: number; precioUnitario: number; subtotal: number; color: string }[];
  };
  kardexAplicado: boolean;
  puedeReaplicarKardex?: boolean;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  id: string;
  ventaReferencia?: string | null;
  estado: 'PENDIENTE' | 'CONFIRMADO' | 'CANCELADO' | string;
  estadoPago?: string | null;
  carritoId?: string | null;
  referenciaPago?: string | null;
  transactionId?: string | null;
  monto?: number | null;
  montoCentavos?: number | null;
  moneda?: string | null;
  origenComision?: string | null;
  confirmadaEn?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  terceroId?: { id?: string; nombreCompleto?: string; razonSocial?: string; nombre?: string; numeroDocumento?: string; correo?: string; email?: string } | null;
  auditoriaPagoId?: { id?: string; referenciaPersonalizada?: string; transactionId?: string; emailCliente?: string; clienteNombre?: string; clienteDocumento?: string; estado?: string } | null;
}

export type AuditoriaProductoFiltros = {
  q?: string; estado?: string; fechaDesde?: string; fechaHasta?: string; limit?: number; skip?: number;
};

export interface AuditoriaProductoCheck {
  conciliacion?: ConciliacionCobro | null; detalleConciliacion?: string;
  _id?: string; iud?: string; referenciaPersonalizada: string; referencia?: string | null;
  transactionId?: string | null; estado: string; emailCliente: string; clienteDocumento?: string | null;
  clienteNombre?: string | null; monto: number; montoCentavos: number; moneda: string; procesado: boolean; endpoint?: string;
  carritoId?: string | null; fechaCreacion: string; fechaActualizacion?: string | null;
}

export interface ProcesoCarrito {
  id: string;
  referencia: string;
  tipoUsuario: 'PUBLICO' | 'AUTENTICADO';
  usuario: string;
  tercero?: {
    terceroId?: string | null;
    tipoPersona?: string | null;
    nombre?: string | null;
    tipoDocumento?: string | null;
    numeroDocumento?: string | null;
    email?: string | null;
    telefono?: string | null;
  } | null;
  etapa: 'CARRITO' | 'DATOS_CLIENTE' | 'PAGO' | 'ABANDONADO';
  estado: string;
  cantidadProductos: number;
  cantidadUnidades: number;
  total: number;
  moneda: string;
  pasos: { carrito: boolean; datosCliente: boolean; pago: boolean; aprobado: boolean };
  iniciadoEn: string | null;
  ultimaActividad: string | null;
}

export interface ProcesosCarritoResponse {
  total: number;
  resumen: { publicos: number; autenticados: number; enPago: number; abandonados: number };
  data: ProcesoCarrito[];
}

export interface PedidoAprobadoLinea {
  productoId: string | null;
  nombre: string;
  sku: string | null;
  skuOrigen: string | null;
  cantidad: number;
  precioUnitario: number;
  precioVentaCobrado: number;
  /** Base persistida sin impuestos y con descuentos; no se recalcula en pantalla. */
  baseImponible?: number;
  precioVentaRelacion: number;
  precioSkuOrigen: number;
  costoUnitarioSku: number;
  costoUnitarioMovimiento: number;
  costoFuente: 'INVENTARIO_MOVIMIENTOS' | 'INVENTARIO_SALDOS';
  movimientosKardex: number;
  stockActualKardex: number | null;
  margenUnitario: number;
  margenTotal: number;
  margenPorcentaje: number | null;
  subtotal: number;
}

export interface PedidoResumenMargen {
  costoTotal: number;
  ventaItemsTotal: number;
  margenTotal: number;
  margenPorcentaje: number | null;
}

export interface ComisionWompiResumen {
  comisionBase: number;
  ivaComision: number;
  descuentoTotal: number;
  netoEstimado: number;
}

export interface ComisionWompiDetalle extends ComisionWompiResumen {
  aplica: boolean;
  tipoTarifa: 'NO_WOMPI' | 'QR_1_PORCIENTO' | 'ESTANDAR_2_65_MAS_700';
}

export interface PedidoAprobado {
  id: string;
  carritoId: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  invoiceEstado: string | null;
  /** Solo en facturas anuladas: motivo, fecha y nombre de quien anuló (auditoría: solo nombre). */
  anulacion?: { motivo: string; fecha: string | null; anuladoPorNombre: string } | null;
  transactionId: string | null;
  emitidaEn: string | null;
  ventaReferencia: string | null;
  referenciaPago: string | null;
  pagoEstado: string;
  comisionWompiEstimada: ComisionWompiDetalle;
  facturaElectronica?: {
    id: string;
    numero: string;
    cufe: string;
    estadoTransmision: string;
    ultimoError?: string | null;
    medioPagoEtiqueta?: string;
  } | null;
  fechaPedido: string | null;
  total: number;
  moneda: string;
  cantidadTotalUnidades: number;
  resumenMargen: PedidoResumenMargen;
  facturacion: {
    nombre: string;
    email: string;
    telefono: string;
    tipoDocumento: string;
    numeroDocumento: string;
    tipoPersona: string | null;
    ciudad: string;
    departamento: string;
    direccion: string;
  };
  kardexAplicado?: boolean;
  kardexSalidasRegistradas?: number;
  estadoKardex?: 'APLICADO' | 'PENDIENTE' | 'REVISAR_ITEMS' | 'PENDIENTE_CONFIRMACION' | 'NO_APLICA';
  motivoKardex?: string;
  puedeReaplicarKardex?: boolean;
  seguimiento: PedidoSeguimiento;
  items: PedidoAprobadoLinea[];
}

export interface PedidoEstadoCatalogo {
  id: string | null;
  codigo: string;
  nombre: string;
  descripcion: string;
  orden: number;
  color: string;
  esInicial: boolean;
  esFinal: boolean;
  activo: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface PedidoSeguimientoHistorial {
  codigo: string;
  nombre: string;
  color: string;
  orden: number;
  fecha: string | null;
  observacion?: string;
  notificacionCorreo?: {
    estado: 'ENVIADO' | 'FALLIDO' | 'OMITIDO';
    destinatario: string;
    error: string;
    fecha: string | null;
  } | null;
}

export interface PedidoSeguimiento {
  id: string | null;
  invoiceId: string | null;
  carritoId: string | null;
  terceroId: string | null;
  estadoActual: {
    estadoId?: string | null;
    codigo: string;
    nombre: string;
    color: string;
    orden: number;
    esFinal?: boolean;
  };
  historial: PedidoSeguimientoHistorial[];
  rutaEstados: PedidoEstadoCatalogo[];
  activo: boolean;
  updatedAt?: string | null;
}
