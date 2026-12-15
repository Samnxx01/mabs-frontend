export type InventarioApiResult<T> = {
  data: T;
  msg?: string;
};

export type MetodoValuacion = 'PROMEDIO' | 'FIFO';

export type MetodoValuacionOpcion = {
  codigo: MetodoValuacion;
  label: string;
  descripcion?: string;
  orden: number;
};

export type MetodosValuacionParametrizacion = {
  metodoActivo: MetodoValuacion;
  metodoBloqueadoDesdeAnioFiscal?: number | null;
  opciones: MetodoValuacionOpcion[];
};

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

export type TipoAjuste = 'POSITIVO' | 'NEGATIVO';

export type EstadoAjuste = 'SOLICITADO' | 'APROBADO' | 'RECHAZADO';

export type InventarioFormularioRutaOpcion = {
  id: string;
  name: string;
  path: string;
  tipoNodo: string;
  component?: string | null;
  formulariosConfig?: {
    habilitado?: boolean;
    modoAsignacion?: 'TENANT' | 'USUARIO' | 'NINGUNO' | string;
    tenantIds?: string[];
    usuarioIds?: string[];
    soloDios?: boolean;
  };
};

export type InventarioConfigTarjeta = {
  id: string;
  tenantSuperAdminId?: string | null;
  rutaId: string | null;
  tab?: string | null;
  moduloPath?: string | null;
  titulo: string;
  descripcion: string;
  path: string;
  iconKey?: string | null;
  orden: number;
  contenido?: Record<string, unknown>;
};

export type InventarioConfigTarjetaInput = {
  titulo?: string;
  descripcion?: string;
  path?: string;
  tab?: string | null;
  moduloPath?: string | null;
  iconKey?: string | null;
  orden?: number;
  rutaId?: string | null;
  contenido?: Record<string, unknown>;
};

/** Tenant global visible segun JWT o tenantSuperAdminId (DIOS). */
export type InventarioTenantGlobalOpcion = {
  iud: string;
  label: string;
  codigoJerarquia?: string | null;
};

/** tenantJerarquiaCounter con corporativo + tenantSuperAdmin (misma regla que jerarquia de usuarios). */
export type InventarioTenantSuperAdminOpcion = {
  iud: string;
  label: string;
  codigoJerarquia?: string | null;
  codigoPadre?: string | null;
  secuenciaJerarquia?: number | null;
  profundidad?: number;
};

export type InventarioJerarquiaSaCounterIndice = {
  tenantSuperAdminId: string;
  codigoJerarquia?: string | null;
  codigoPadre?: string | null;
  secuenciaJerarquia?: number | null;
  corporativoId?: string | null;
};

export type InventarioFormulariosAutorizacionPolicy = {
  esDios?: boolean;
  esTenantSuperAdmin?: boolean;
  puedeEditarAccionesTenant?: boolean;
};

export interface InventarioConfig {
  _id?: string;
  metodoValuacion: MetodoValuacion;
  metodoValuacionConfigId?: string | null;
  metodoValuacionDetalle?: {
    id: string | null;
    codigo: MetodoValuacion;
    label: string;
    descripcion?: string;
    orden?: number;
  };
  metodoBloqueadoDesdeAnioFiscal?: number | null;
  periodosCerrados: string[];
  compras?: InventarioComprasConfig;
  reglasContables?: InventarioReglasContablesConfig;
  productos?: InventarioProductosConfig;
  kardex?: InventarioKardexConfig;
  documentosSoporte?: DocumentoSoporteTipoConfig[];
  monedaInventario?: MonedaInventarioConfig;
}

export interface EstadoOrdenCompraConfig {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  activo: boolean;
  esEstadoInicial?: boolean;
  permiteEditarOrden?: boolean;
  permiteConfirmarOrden?: boolean;
  estadoDestinoConfirmacion?: string;
  permiteComprobanteEntrada?: boolean;
  generaComprobanteContable?: boolean;
  aplicaKardex?: boolean;
  causalIds?: string[];
}

export interface TipoMovimientoEstadoRelacion {
  tipoEstadoId: EstadoOrdenCompraConfig | string;
  causalIds?: Array<InventarioCausalAjuste | string>;
  esInicial: boolean;
  permiteEditar: boolean;
  permiteConfirmar: boolean;
  estadoDestinoId?: EstadoOrdenCompraConfig | string | null;
  aplicaKardex: boolean;
  generaComprobanteContable: boolean;
  activo: boolean;
}

export interface InventarioComprasConfig {
  recepcionAutomatica: boolean;
  estadosOrdenCompra?: EstadoOrdenCompraConfig[];
  /** Códigos de ámbito cuyas reglas de impuesto aplican a las OC. Vacío = dinámico (todas las reglas IVA activas). */
  ambitosReglaImpuesto?: string[];
  /** Tributo activo de DIAN_TRIBUTOS para la OC. 01 = IVA. */
  codigoDianImpuesto?: string;
  /** @deprecated El alcance se guarda en `InventarioConfig.reglasContables.tenantsCompartidos`. */
  tenantsReglaImpuesto?: string[];
  /**
   * Tenants que comparten entre sí sus reglas contables (payload de escritura). Sus usuarios ven y
   * usan el conjunto de todos ellos en compras, carrito/POS, factura electrónica y la matriz de
   * aplicación. Vacío = cada tenant solo ve las suyas. No cambia quién puede editarlas.
   */
  tenantsCompartidosReglas?: string[];
}

export interface InventarioReglasContablesConfig {
  /** Tenants que comparten sus reglas contables entre sí. */
  tenantsCompartidos?: string[];
}

export type TipoEstadoInventarioDominio = 'ORDEN_COMPRA' | 'RECEPCION_COMPRA' | 'INVENTORY_LEDGER';

export interface InventarioProductosConfig {
  /** Ámbitos cuyas reglas aparecen en el formulario. Vacío = todas las activas. */
  ambitosReglaContable?: string[];
}

/** false = validar duplicados (recomendado); true = omitir validación. */
export type InventarioKardexAuditoriaParametro = {
  usuarioId: string | null;
  usuarioCorreo: string | null;
  modificadoEn: string | null;
  valorAnterior: boolean | null;
  valorNuevo: boolean | null;
};

export interface InventarioKardexConfig {
  omitirControlDuplicado: boolean;
  auditoria?: InventarioKardexAuditoriaParametro;
  historial?: InventarioKardexAuditoriaParametro[];
}

export interface MonedaInventarioConfig {
  monedaBase: string;
  monedaBaseId?: string | null;
  monedaCompra: string;
  monedaCompraId?: string | null;
  simbolo: string;
  decimales: number;
  formato: string;
  convertirPorTrm: boolean;
  conversionGrupoId?: string | null;
  conversionesMoneda?: ConversionMonedaConfig[];
}

export interface ConversionMonedaConfig {
  id: string;
  monedaOrigen: string;
  monedaOrigenId?: string | null;
  monedaDestino: string;
  monedaDestinoId?: string | null;
  tasa: number;
  fuente: string;
  fechaVigencia?: string | null;
  activo: boolean;
}

export interface InventarioTrmHistorico {
  id: string;
  monedaBase: string;
  monedaOrigen: string;
  valor: number;
  fechaVigencia: string;
  fuente: string;
  sincronizacionAutomatica: boolean;
  estado: 'ACTIVA' | 'HISTORICA';
  createdAt?: string;
  updatedAt?: string;
}

export interface InventarioTrmHistoricoPayload {
  monedaBase: string;
  monedaOrigen: string;
  valor: number;
  fechaVigencia: string;
  fuente: string;
  sincronizacionAutomatica?: boolean;
}

export interface MonedaCopOption {
  _id?: string;
  iud?: string;
  monedas: string;
  estadoMoneda: boolean;
  activosInventory?: boolean;
  activoWompi?: boolean;
}

export interface HistorialCicloSecuencia {
  ciclo: number;
  prefijo: string;
  consecutivoDesde: number;
  consecutivoHasta: number;
  totalEmitidos: number;
  maxRegistros: number;
  cerradoEn?: string;
}

export interface DocumentoSoporteTipoConfig {
  id: string;
  codigo: string;
  nombre?: string | null;
  descripcion?: string | null;
  dominioSecuencia?: 'VENTA' | 'INVENTARIO' | null;
  prefijo: string;
  padding: number;
  siguiente: number;
  /** Tope de emisiones; null = solo límite por dígitos. */
  maxRegistrosSecuencia?: number | null;
  cicloActual?: number;
  consecutivoInicioCiclo?: number;
  emisionesEnCiclo?: number;
  maxRegistrosCiclo?: number;
  disponiblesEnCiclo?: number;
  cicloCompleto?: boolean;
  historialCiclos?: HistorialCicloSecuencia[];
  activo: boolean;
  totalRecepciones?: number;
  puedeReiniciarSecuencia?: boolean;
}

export interface InventarioLibroFiscalConfig {
  id: string;
  iud?: string | null;
  codigo: string;
  nombre: string;
  tipoLibro: string;
  periodicidad: string;
  formato: 'PDF' | 'EXCEL' | 'XML' | 'CSV';
  monedaId: string;
  moneda?: string;
  prefijo: string;
  padding: number;
  siguiente: number;
  anioFiscal: number;
  descripcion?: string;
  activo: boolean;
}

export interface InventarioLibroFiscalCatalogoHijo {
  id?: string;
  iud?: string | null;
  codigo: string;
  nombre: string;
  descripcion?: string;
  activo: boolean;
}

export interface DocumentoRelacionado {
  tipo: string;
  numero: string;
  idExterno?: string | null;
}

export interface InventarioTipoMovimiento {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  naturaleza: 'ENTRADA' | 'SALIDA';
  estado: boolean;
}

export type TipoUnidadMedida = string;

export interface InventarioTipoUnidadMedida {
  _id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
}

export interface InventarioUnidadMedida {
  _id: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  tipoUnidad?: TipoUnidadMedida;
  esUnidadBaseInventario?: boolean;
  unidadBaseRelacionada?: { _id: string; codigo: string; nombre: string } | null;
  factorConversionHaciaBase?: number | null;
}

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

export interface UbicacionInventario {
  pasillo?: string | null;
  estante?: string | null;
  nivel?: string | null;
  descripcion?: string;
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

export interface InventarioTipoAjuste {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  direccion: TipoAjuste;
  descripcion?: string;
  estado: boolean;
}

export interface InventarioCausalAjuste {
  _id?: string;
  iud?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  tipoMovimientoId?: InventarioTipoMovimiento | string | null;
  tipoMovimiento?: InventarioTipoMovimiento | null;
  tipoMovimientoReferenciaId?: string | null;
  tipoMovimientoRelacionValida?: boolean;
  estado: boolean;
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

export interface AjusteInventario {
  _id?: string;
  iud?: string;
  sku: string;
  bodega: string;
  bodegaDestino?: string | null;
  tipoAjusteCodigo?: string;
  tipoAjuste: TipoAjuste;
  recepcionCompraId?: string | null;
  causal: string;
  cantidad: number;
  costoUnitarioReferencia?: number;
  observacion?: string;
  estado: EstadoAjuste;
  movimientoId?: string | null;
  movimientoEntradaId?: string | null;
  createdAt?: string;
}

export interface AjustePayload {
  recepcionCompraId?: string;
  sku: string;
  bodega: string;
  bodegaDestino?: string;
  tipoAjusteCodigo: string;
  causal: string;
  cantidad: number;
  costoUnitarioReferencia?: number;
  observacion?: string;
  ubicacion?: UbicacionInventario;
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
  documentoTipo: 'COMPROBANTE_ENTRADA' | 'COMPROBANTE_ORDEN_COMPRA' | 'COMPROBANTE_CONTABLE' | 'FACTURA_PROVEEDOR_LEGACY' | 'ORDEN_COMPRA' | 'FACTURA_DIAN_COMPRA' | 'FACTURA_DIAN_VENTA' | null;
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

export interface CrearComprobanteContablePayload {
  sku: string;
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
