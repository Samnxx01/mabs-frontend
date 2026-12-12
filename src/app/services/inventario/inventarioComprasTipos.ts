/**
 * Contratos de proveedores, órdenes de compra y recepciones. Solo tipos.
 */

import type { ReporteKardexEntradaLinea, UbicacionInventario } from './inventarioStockTipos';

export interface InventarioProveedor {
  _id?: string;
  iud?: string;
  nombre: string;
  nit: string;
  correo?: string;
  telefono?: string;
  direccion?: string;
  aplicaIva?: boolean;
  tipoProveedorId?: InventarioTipoProveedor | string | null;
  tipoProveedorNombre?: string;
  paisId?: string;
  paisNombre?: string;
  departamentoId?: string;
  departamentoNombre?: string;
  ciudadId?: string;
  ciudadNombre?: string;
  estado?: boolean;
}

export interface InventarioTipoProveedor {
  _id: string;
  iud?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
}

export interface OrdenCompraItemLinea {
  sku: string;
  /** Referencia al catálogo de productos; se resuelve desde el SKU si no se envía. */
  productoId?: string | null;
  nombreProducto?: string;
  descripcion?: string;
  cantidadOrdenada: number;
  costoUnitario: number;
  descuentoPorcentaje?: number;
  descuento?: number;
  impuestoPorcentaje?: number;
  impuestos?: number;
  /** Código de la ReglaContable usada para autocompletar `impuestoPorcentaje`; null si fue manual. */
  codigoReglaImpuesto?: string | null;
  baseCalculoReglaAlGuardar?: string | null;
  baseImpuestoAlGuardar?: number | null;
  tarifaReglaAlGuardar?: number | null;
  montoFijoReglaAlGuardar?: number | null;
  subtotal?: number;
  bodega: string;
  ubicacion?: UbicacionInventario;
}

export interface RecepcionOrdenCompraPayload {
  numeroRecepcion: string;
  documentoSoporte: { tipo: string; numero: string };
  /** true = confirma y ocupa secuencia; false = borrador PENDIENTE_APROBACION sin kardex. */
  confirmar?: boolean;
  /** En subproceso manual: true fuerza kardex aunque recepción no sea automática. */
  aplicarKardex?: boolean;
  estado?: boolean;
  items: Array<{
    ordenItemIndex?: number;
    sku: string;
    cantidadRecibida: number;
  }>;
}

export interface RecepcionOrdenCompraResponse {
  /** Indica si al confirmar se registró kardex (recepción automática o estado explícito true). */
  aplicoKardex?: boolean;
  aplicoContable?: boolean;
  msg?: string;
  reporteKardex?: ReporteKardexEntradaLinea[];
  comprobanteContable?: {
    tipo?: string;
    numero?: string;
    documentoSoporteId?: string | null;
    confirmadoEn?: string;
    usuario?: { correo?: string; nombre?: string };
  } | null;
  orden: InventarioOrdenCompra;
  recepcion: {
    _id?: string;
    iud?: string;
    id?: string;
    numeroRecepcion: string;
    estado?: 'PENDIENTE_APROBACION' | 'APROBADA' | 'RECHAZADA' | 'ANULADA';
    documentoSoporte?: { tipo: string; numero: string };
    comprobanteContable?: {
      tipo?: string;
      numero?: string;
      documentoSoporteId?: string | null;
      confirmadoEn?: string;
      usuario?: { correo?: string; nombre?: string };
    } | null;
    items: Array<{
      sku: string;
      cantidadRecibida: number;
      costoUnitario: number;
      bodega: string;
      movimientoKardexId?: string | null;
      estadoKardex?: 'NO_CONFIRMADO' | 'CONFIRMADO';
    }>;
    createdAt?: string;
    updatedAt?: string;
  };
}

export interface EliminarOrdenCompraResponse {
  eliminado: boolean;
  id: string;
  recepcionesAnuladas?: number;
  reversionAutomatica?: boolean;
  modoRecepcion?: 'AUTOMATICA' | 'MANUAL';
  casoOmisoTenant?: boolean;
  auditoriaId?: string;
}

export interface AuditoriaOrdenCompra {
  usuarioId?: string;
  timestamp?: string;
  ipOrigen?: string;
  usuario?: {
    correo?: string;
    nombre?: string;
  };
}

/** Resultado de revisar una orden (solo lectura): proveedor de la orden vs proveedor resuelto en cada movimiento de kardex. */
export interface RevisionOrdenCompra {
  orden: { id: string; numeroOrden: string; estado: string; proveedor: { id: string; nombre: string; nit: string } };
  recepciones: number;
  lineas: Array<{
    recepcion: string;
    sku: string;
    movimientoId: string;
    proveedorKardex: { id: string | null; nombre: string; nit: string } | null;
    coincide: boolean;
  }>;
  sinProveedorEnKardex: number;
  conProveedorDistinto: number;
  sincronizado: boolean;
  actualizada?: boolean;
}

export interface InventarioOrdenCompra {
  _id?: string;
  iud?: string;
  id?: string;
  numeroOrden: string;
  numeroRemision?: string;
  numeroFacturaElectronico?: string;
  concepto?: string;
  justificacion?: string;
  fechaOrden?: string;
  proveedor: { id?: string; nombre: string; nit: string };
  documentoLegalCompra: { tipo: string; numero: string; fecha: string };
  estado: string;
  nRecepciones?: number;
  comprobanteContable?: {
    tipo?: string;
    numero?: string;
    documentoSoporteId?: string | null;
    confirmadoEn?: string;
    usuario?: {
      correo?: string;
      nombre?: string;
    };
  } | null;
  procesoCompra?: {
    recepcionAutomatica?: boolean;
    modoRecepcion?: 'AUTOMATICA' | 'MANUAL';
  };
  items: Array<OrdenCompraItemLinea & { cantidadRecibida?: number }>;
  auditoria?: AuditoriaOrdenCompra;
  createdAt?: string;
  updatedAt?: string;
  auditoriaUltimaEdicion?: AuditoriaOrdenCompra & {
    concepto?: string;
    justificacion?: string;
  };
}

export interface SiguienteNumeroOrdenCompra {
  year: number;
  secuencial: number;
  numeroOrden: string;
}
