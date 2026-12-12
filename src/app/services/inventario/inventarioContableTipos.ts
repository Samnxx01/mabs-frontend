/**
 * Contratos del ledger, los comprobantes contables, el diario de asientos y su visor. Solo tipos.
 */

export interface InventoryLedgerMovement {
  _id: string;
  tenantId: string;
  productId: string;
  direction: 'IN' | 'OUT';
  movementType: 'PURCHASE' | 'SALE' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'REVERSAL';
  quantity: number;
  unitCost: number;
  totalCost: number;
  referenceDocument: {
    type: string;
    number: string;
    comprobanteId?: string | null;
    ordenCompraId?: string | null;
    invoiceId?: string | null;
    issuedAt?: string | null;
  };
  parentTransactionId?: string | null;
  reason: string;
  transactionHash: string;
  previousHash?: string | null;
  audit?: {
    usuario?: {
      nombre?: string;
      correo?: string | null;
    } | null;
    usuarioCorreo?: string | null;
    ipOrigen?: string;
    timestamp?: string;
    ejecutadoEn?: string;
  };
  createdAt?: string;
  updatedAt?: string;
  parent?: InventoryLedgerMovement | null;
}

export interface LedgerByInvoiceResponse {
  invoiceId: string;
  tenantId: string;
  documento: Record<string, unknown> | null;
  /** Origen del documento. De los `COMPROBANTE_*`, el backend hoy solo emite `COMPROBANTE_ENTRADA`. */
  documentoTipo:
    | 'FACTURA_PROVEEDOR_LEGACY'
    | 'ORDEN_COMPRA'
    | 'FACTURA_DIAN_COMPRA'
    | 'FACTURA_DIAN_VENTA'
    | 'COMPROBANTE_ENTRADA'
    | 'COMPROBANTE_ORDEN_COMPRA'
    | 'COMPROBANTE_CONTABLE'
    | null;
  estadoValidacion: string | null;
  mensajeValidacion: string | null;
  validada: boolean;
  total: number;
  movements: InventoryLedgerMovement[];
}

export interface InventarioComprobanteContable {
  id: string;
  tipo: string;
  numero: string;
  comprobanteId?: string | null;
  documentoSoporteId?: string | null;
  comprobanteEntrada?: {
    tipo?: string | null;
    numero?: string;
    documentoSoporteId?: string | null;
  } | null;
  invoiceId?: string | null;
  creadoEn?: string | null;
  actualizadoEn?: string | null;
  fechaPrimera?: string;
  fechaUltima?: string;
  totalMovimientos: number;
  totalProductos: number;
  tiposMovimiento: string[];
  direcciones: string[];
  cantidadEntrada: number;
  cantidadSalida: number;
  valorEntrada: number;
  valorSalida: number;
  ultimoHash?: string | null;
  razonUltima?: string | null;
  usuario?: {
    nombre?: string;
    correo?: string | null;
  } | null;
  ejecutadoEn?: string | null;
  ipOrigenEjecutor?: string | null;
}

export interface InventarioComprobantesContablesPage {
  data: InventarioComprobanteContable[];
  total: number;
  page: number;
  limit: number;
}

/** Vistas del diario: un asiento por movimiento de inventario o los ingresos por ventas y membresías. */
export type VistaAsientos = 'asientos' | 'ingresos';

export interface AsientoContable {
  id: string;
  origen: string;
  fecha: string;
  tipo: string;
  direccion: 'IN' | 'OUT' | null;
  secuencias: Array<{ rol: string; tipo: string; numero: string }>;
  producto: { nombre: string | null; sku: string | null } | null;
  /** Bodega cuyo stock afectó el movimiento; null en asientos de ingreso. */
  bodega?: string | null;
  cantidad: number | null;
  costoUnitario: number | null;
  total: number;
  lineas: Array<{ concepto: string; cuenta: string | null; debito: number; credito: number; bodega?: string }>;
  motivo: string | null;
  usuario: { nombre: string | null; correo: string | null } | null;
  ip: string | null;
  hash: string | null;
  hashAnterior: string | null;
  esReversa: boolean;
}

export interface AsientoPendiente {
  id: string;
  origen: string | null;
  documento: string | null;
  fecha: string;
  total: number;
  estado: string;
  motivo: string | null;
  intentos: number;
  esReversa: boolean;
}

export interface AsientosPage {
  data: AsientoContable[];
  total: number;
  page: number;
  limit: number;
  resumen: { totalAsientos: number; valorEntrada?: number; valorSalida?: number; cantidadEntrada?: number; cantidadSalida?: number;
    porBodega?: Array<{ bodega: string | null; valorEntrada: number; valorSalida: number; cantidadEntrada: number; cantidadSalida: number }>;
  };
  pendientes: AsientoPendiente[];
}

export type CodigoTotalVisor =
  | 'ASIENTOS' | 'DEBITOS_CREDITOS' | 'ENTRADAS_VALOR' | 'SALIDAS_VALOR'
  | 'ENTRADAS_CANTIDAD' | 'SALIDAS_CANTIDAD' | 'SIN_CONTABILIZAR';

export type PeriodoInicialVisor = 'MES_ACTUAL' | 'MES_ANTERIOR' | 'ANIO_ACTUAL' | 'FIJO';

export interface TotalVisorContable {
  codigo: CodigoTotalVisor;
  etiqueta: string;
  visible: boolean;
  orden: number;
}

/** Parametrización editable del visualizador de asientos. */
export interface VisorContableParametros {
  zonaNombre: string;
  desfaseHorarioHoras: number;
  aniosHaciaAtras: number;
  periodoInicial: PeriodoInicialVisor;
  anioFijo: number | null;
  /** 0 = todo el año. */
  mesFijo: number | null;
  permitirTodoElAnio: boolean;
  totales: TotalVisorContable[];
}

/** Parametrización vigente más lo que resuelve el backend: periodo inicial y años ofrecidos. */
export interface VisorContable extends VisorContableParametros {
  periodo: { anio: number; mes: number };
  anios: number[];
}

export interface FiltroPeriodoContable {
  anio?: number;
  mes?: number;
}

export interface CrearComprobanteContablePayload {
  sku: string;
  /** Bodega cuyo stock afecta el comprobante (obligatoria). */
  bodega: string;
  direction: 'IN' | 'OUT';
  quantity: number;
  unitCost?: number;
  reason: string;
  documentoCodigo?: string;
  usarSecuenciaAutomatica?: boolean;
  referenceDocument: {
    type?: string;
    number?: string;
    issuedAt?: string | null;
  };
}

export interface SiguienteNumeroComprobantePreview {
  codigo: string;
  prefijo: string;
  padding: number;
  siguiente: number;
  siguienteFormateado: string;
}
