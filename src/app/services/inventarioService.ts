import { apiFetch } from './api';
import type { ApiResponsePayload } from '@/app/utils/apiErrorMessage';
import type { UsuarioOption } from './routesService';
import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';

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

const tenantSuperAdminIdQuery = (tenantSuperAdminId?: string): string => {
  const ancla = normalizePublicIdForApi(tenantSuperAdminId);
  return ancla && isOpaqueDocumentId(ancla)
    ? `?tenantSuperAdminId=${encodeURIComponent(ancla)}`
    : '';
};

const formulariosAutorizacionOpcionesQuery = (
  tenantSuperAdminId?: string,
  opts?: { soloCatalogo?: boolean },
): string => {
  const params = new URLSearchParams();
  const ancla = normalizePublicIdForApi(tenantSuperAdminId);
  if (ancla && isOpaqueDocumentId(ancla)) {
    params.set('tenantSuperAdminId', ancla);
  }
  if (opts?.soloCatalogo) params.set('soloCatalogo', '1');
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

const tarjetasConfigQuery = (tenantSuperAdminId?: string): string =>
  tenantSuperAdminIdQuery(tenantSuperAdminId);

const GET_CACHE_TTL_MS = 15_000;
const getCache = new Map<string, { expiresAt: number; value: unknown }>();
const getEnCurso = new Map<string, Promise<unknown>>();

const getConCache = async <T>(key: string, loader: () => Promise<T>): Promise<T> => {
  const cached = getCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value as T;

  const pendiente = getEnCurso.get(key);
  if (pendiente) return pendiente as Promise<T>;

  const request = loader()
    .then((value) => {
      getCache.set(key, { expiresAt: Date.now() + GET_CACHE_TTL_MS, value });
      return value;
    })
    .finally(() => {
      getEnCurso.delete(key);
    });
  getEnCurso.set(key, request);
  return request;
};

const invalidarCacheConfiguracionFormularios = (): void => {
  for (const key of getCache.keys()) {
    if (key.startsWith('formularios-opciones:') || key.startsWith('tarjetas-config:')) {
      getCache.delete(key);
    }
  }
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

const detalleComprobanteEnCurso = new Map<string, Promise<ComprobanteEntradaDetalle>>();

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

/** Id público del ajuste (`iud` en API; `_id` en respuestas sin enmascarar). */
export const getAjusteInventarioId = (
  ajuste: Pick<AjusteInventario, '_id' | 'iud'> | null | undefined,
): string => String(ajuste?._id || ajuste?.iud || '').trim();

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
  documentoTipo: 'FACTURA_PROVEEDOR_LEGACY' | 'ORDEN_COMPRA' | 'FACTURA_DIAN_COMPRA' | 'FACTURA_DIAN_VENTA' | null;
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

const buildQuery = (params: Record<string, string | number | undefined | null>): string => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return text ? `?${text}` : '';
};

/** Respuestas `{ ok, data }`; si `data` no es arreglo, devuelve `[]` para no romper `.length` / `.map` en UI. */
const listaDesdeResp = <T>(resp: unknown): T[] => {
  if (!resp || typeof resp !== 'object') return [];
  const d = (resp as { data?: unknown }).data;
  return Array.isArray(d) ? (d as T[]) : [];
};

const inventarioService = {
  async obtenerConfig(): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config', { method: 'GET' });
    return resp?.data as InventarioConfig;
  },

  async obtenerMetodosValuacionOpciones(): Promise<MetodosValuacionParametrizacion> {
    const resp = await apiFetch('/api/inventario/config/metodo-valuacion/opciones', { method: 'GET' });
    return resp?.data as MetodosValuacionParametrizacion;
  },

  async guardarMetodoValuacion(
    metodoValuacion: MetodoValuacion,
    params: { anioFiscal?: number | string | null } = {},
  ): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/metodo-valuacion', {
      method: 'PUT',
      body: {
        metodoValuacion,
        ...(params.anioFiscal != null && params.anioFiscal !== '' ? { anioFiscal: Number(params.anioFiscal) } : {}),
      },
    });
    return resp?.data as InventarioConfig;
  },

  /** @deprecated Preferir guardarMetodoValuacion (PUT). */
  async actualizarMetodoValuacion(metodoValuacion: MetodoValuacion): Promise<InventarioConfig> {
    return this.guardarMetodoValuacion(metodoValuacion);
  },

  async actualizarMonedaInventario(monedaInventario: MonedaInventarioConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/moneda', {
      method: 'PUT',
      body: monedaInventario,
    });
    return resp?.data as InventarioConfig;
  },

  async listarTrmHistorico(): Promise<InventarioTrmHistorico[]> {
    const resp = await apiFetch('/api/inventario/config/trm/historico', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTrmHistorico[];
  },

  async guardarTrmHistorico(payload: InventarioTrmHistoricoPayload): Promise<InventarioTrmHistorico> {
    const resp = await apiFetch('/api/inventario/config/trm/historico', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as InventarioTrmHistorico;
  },

  async listarMonedasCop(): Promise<MonedaCopOption[]> {
    const resp = await apiFetch('/api/monedas/seguridad/listar/monedas', { method: 'GET' });
    const rows = Array.isArray(resp?.monedas) ? resp.monedas : [];
    return rows as MonedaCopOption[];
  },

  async sincronizarMonedasInventory(): Promise<MonedaCopOption[]> {
    const resp = await apiFetch('/api/inventario/config/monedas-inventory/sincronizar', { method: 'PUT' });
    const rows = Array.isArray(resp?.data?.monedas) ? resp.data.monedas : [];
    return rows as MonedaCopOption[];
  },

  async listarEstadosOrdenCompra(): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch('/api/inventario/config/compras/estados-orden', { method: 'GET' });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async guardarEstadosOrdenCompra(estados: EstadoOrdenCompraConfig[]): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch('/api/inventario/config/compras/estados-orden', {
      method: 'PUT',
      body: { estados },
    });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async actualizarConfigCompras(compras: InventarioComprasConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/compras', {
      method: 'PUT',
      body: compras,
    });
    return resp?.data as InventarioConfig;
  },

  async listarTiposEstado(
    dominio: TipoEstadoInventarioDominio,
    options: { soloActivos?: boolean } = {},
  ): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch(
      `/api/inventario/config/tipos-estado/${dominio}?soloActivos=${options.soloActivos !== false}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async guardarTiposEstado(
    dominio: TipoEstadoInventarioDominio,
    estados: EstadoOrdenCompraConfig[],
  ): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado/${dominio}`, {
      method: 'PUT',
      body: { estados },
    });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async listarEstadosTipoMovimiento(tipoMovimientoId: string): Promise<TipoMovimientoEstadoRelacion[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado-flujo/${encodeURIComponent(tipoMovimientoId)}`, { method: 'GET' });
    return (resp?.data ?? []) as TipoMovimientoEstadoRelacion[];
  },

  async guardarEstadosTipoMovimiento(
    tipoMovimientoId: string,
    relaciones: TipoMovimientoEstadoRelacion[],
  ): Promise<TipoMovimientoEstadoRelacion[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado-flujo/${encodeURIComponent(tipoMovimientoId)}`, {
      method: 'PUT',
      body: { relaciones },
    });
    return (resp?.data ?? []) as TipoMovimientoEstadoRelacion[];
  },

  async actualizarConfigProductos(productos: InventarioProductosConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/productos', {
      method: 'PUT',
      body: productos,
    });
    return resp?.data as InventarioConfig;
  },

  async actualizarConfigKardex(kardex: InventarioKardexConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/kardex', {
      method: 'PUT',
      body: kardex,
    });
    return resp?.data as InventarioConfig;
  },

  async listarDocumentosSoporte(): Promise<DocumentoSoporteTipoConfig[]> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte', { method: 'GET' });
    return (resp?.data ?? []) as DocumentoSoporteTipoConfig[];
  },

  async guardarDocumentosSoporte(documentos: DocumentoSoporteTipoConfig[]): Promise<DocumentoSoporteTipoConfig[]> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte', {
      method: 'PUT',
      body: { documentos },
    });
    return (resp?.data ?? []) as DocumentoSoporteTipoConfig[];
  },

  async cerrarCicloSecuenciaDocumentoSoporte(codigo: string): Promise<{
    codigo: string;
    cicloCerrado: number;
    cicloActual: number;
    consecutivoInicioCiclo: number;
    siguiente: number;
    siguienteFormateado: string;
    historial: HistorialCicloSecuencia;
    config: DocumentoSoporteTipoConfig | null;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/cerrar-ciclo', {
      method: 'POST',
      body: { codigo },
    });
    return resp?.data as {
      codigo: string;
      cicloCerrado: number;
      cicloActual: number;
      consecutivoInicioCiclo: number;
      siguiente: number;
      siguienteFormateado: string;
      historial: HistorialCicloSecuencia;
      config: DocumentoSoporteTipoConfig | null;
    };
  },

  async registrarEmisionesManualesVinculadas(payload: {
    codigo: string;
    desdeSecuencia?: number;
    hastaSecuencia?: number;
    reservarSiguiente?: boolean;
  }): Promise<{
    codigo: string;
    documentoSoporteConfigId: string;
    desde: number;
    hasta: number;
    creados: number;
    vinculados: number;
    ocupados: number;
    omitidos: number;
    registros: Array<{
      id: string;
      secuencia: number;
      numero: string;
      estado: string;
      documentoSoporteConfigId: string;
      omitido?: boolean;
    }>;
    reservaSiguiente: {
      id: string;
      secuencia: number;
      numero: string;
      estado: string;
      documentoSoporteConfigId: string;
    } | null;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/registrar-emision-manual', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as {
      codigo: string;
      documentoSoporteConfigId: string;
      desde: number;
      hasta: number;
      creados: number;
      vinculados: number;
      ocupados: number;
      omitidos: number;
      registros: Array<{
        id: string;
        secuencia: number;
        numero: string;
        estado: string;
        documentoSoporteConfigId: string;
        omitido?: boolean;
      }>;
      reservaSiguiente: {
        id: string;
        secuencia: number;
        numero: string;
        estado: string;
        documentoSoporteConfigId: string;
      } | null;
    };
  },

  async sincronizarSecuenciaDocumentoSoporte(codigo: string): Promise<{
    codigo: string;
    prefijo: string;
    padding: number;
    maxUsado: number;
    siguiente: number;
    siguienteFormateado: string;
    recepcionesConsultadas: string;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/sincronizar-secuencia', {
      method: 'POST',
      body: { codigo },
    });
    return resp?.data as {
      codigo: string;
      prefijo: string;
      padding: number;
      maxUsado: number;
      siguiente: number;
      siguienteFormateado: string;
      recepcionesConsultadas: string;
    };
  },

  async listarTiposLibroFiscalCatalogo(): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/tipos-libro', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarTiposLibroFiscalCatalogo(tipos: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/tipos-libro', {
      method: 'PUT',
      body: { tipos },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarPeriodicidadesLibroFiscalCatalogo(): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/periodicidades', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarPeriodicidadesLibroFiscalCatalogo(periodicidades: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/periodicidades', {
      method: 'PUT',
      body: { periodicidades },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarLibrosFiscales(): Promise<InventarioLibroFiscalConfig[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalConfig[];
  },

  async guardarLibrosFiscales(libros: InventarioLibroFiscalConfig[]): Promise<InventarioLibroFiscalConfig[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales', {
      method: 'PUT',
      body: { libros },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalConfig[];
  },

  async listarPeriodicidadesLibroFiscal(libroFiscalConfigId: string): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/periodicidades`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarPeriodicidadesLibroFiscal(libroFiscalConfigId: string, periodicidades: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/periodicidades`, {
      method: 'PUT',
      body: { periodicidades },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarFormatosLibroFiscal(libroFiscalConfigId: string): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/formatos`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarFormatosLibroFiscal(libroFiscalConfigId: string, formatos: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/formatos`, {
      method: 'PUT',
      body: { formatos },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async obtenerFormulariosAutorizacionOpciones(
    tenantSuperAdminId?: string,
    opts?: { soloCatalogo?: boolean },
  ): Promise<{
    formularios: InventarioFormularioRutaOpcion[];
    tenantGlobales: InventarioTenantGlobalOpcion[];
    tenantSuperAdmins: InventarioTenantSuperAdminOpcion[];
    saArbolRama: InventarioTenantSuperAdminOpcion[];
    jerarquiaSaCounters: InventarioJerarquiaSaCounterIndice[];
    usuarios: UsuarioOption[];
    policy: InventarioFormulariosAutorizacionPolicy;
    meta?: {
      alcance?: string;
      origenResolucion?: string;
      totalRutasActivas?: number;
      totalFormulariosSubformularios?: number;
      totalMostrados?: number;
      ayuda?: string | null;
      inventarioFormulariosModoAlcance?: string;
      requiereParametrizacionTenantSuperAdmin?: boolean;
      tenantSuperAdminAnclaId?: string | null;
      tenantGlobalJerarquiaOk?: boolean;
      totalTenantGlobalEnRama?: number;
      /** true si el ancla JWT tiene SA+ corporativo en tenantJerarquiaCounter (rama restringida). */
      filtroCorporativoCountersActivo?: boolean;
      formulariosFiltradosPorHerencia?: boolean;
      herenciaVistasVacias?: boolean;
      totalVistasHerenciaRama?: number;
      ejecutorBypassHerencia?: boolean;
      totalSaEnArbolRama?: number;
      totalSaArbolRama?: number;
      totalUsuariosRama?: number;
      jwtTenantSuperAdminCanonicoId?: string | null;
      tenantSuperAdminRolParametrizado?: { id: string; nombre: string } | null;
      rolSesionId?: string | null;
      rolSesionNombre?: string | null;
      resolucionSaOk?: boolean;
      rolParametrizadoCoincideSesion?: boolean;
      jwtSaDesincronizado?: boolean;
      diagnosticoRamaUsuarios?: {
        saIdsEnRama?: string[];
        totalTgEnRama?: number;
        totalCorpEnRama?: number;
        totalRolesEnRama?: number;
        propietariosSa?: Array<{ usuarioId: string; saId: string }>;
        documentosRegisCandidatos?: number;
        rechazadosPorFiltro?: number;
        saAnclaResuelto?: string | null;
      } | null;
    };
  }> {
    const q = formulariosAutorizacionOpcionesQuery(tenantSuperAdminId, opts);
    return getConCache(`formularios-opciones:${q}`, async () => {
      const resp = await apiFetch(`/api/inventario/config/formularios-autorizacion/opciones${q}`, { method: 'GET' });
      const data = resp?.data ?? {};
      return {
        formularios: (data.formularios ?? []) as InventarioFormularioRutaOpcion[],
        tenantGlobales: (data.tenantGlobales ?? []) as InventarioTenantGlobalOpcion[],
        tenantSuperAdmins: (data.tenantSuperAdmins ?? []) as InventarioTenantSuperAdminOpcion[],
        saArbolRama: (data.saArbolRama ?? []) as InventarioTenantSuperAdminOpcion[],
        jerarquiaSaCounters: (data.jerarquiaSaCounters ?? []) as InventarioJerarquiaSaCounterIndice[],
        usuarios: (data.usuarios ?? []) as UsuarioOption[],
        policy: (data.policy ?? {}) as InventarioFormulariosAutorizacionPolicy,
        meta: data.meta,
      };
    });
  },

  async listarTarjetasConfig(tenantSuperAdminId?: string): Promise<InventarioConfigTarjeta[]> {
    const q = tarjetasConfigQuery(tenantSuperAdminId);
    return getConCache(`tarjetas-config:${q}`, async () => {
      const resp = await apiFetch(`/api/inventario/config/tarjetas${q}`, {
        method: 'GET',
      });
      return (resp?.data ?? []) as InventarioConfigTarjeta[];
    });
  },

  async actualizarTarjetaConfig(
    id: string,
    body: InventarioConfigTarjetaInput,
    tenantSuperAdminId?: string,
  ): Promise<InventarioConfigTarjeta> {
    const resp = await apiFetch(
      `/api/inventario/config/tarjetas/${encodeURIComponent(id)}${tarjetasConfigQuery(tenantSuperAdminId)}`,
      { method: 'PUT', body },
    );
    invalidarCacheConfiguracionFormularios();
    return resp?.data as InventarioConfigTarjeta;
  },

  async eliminarTarjetaConfig(id: string, tenantSuperAdminId?: string): Promise<{ id: string; eliminada: boolean }> {
    const resp = await apiFetch(
      `/api/inventario/config/tarjetas/${encodeURIComponent(id)}${tarjetasConfigQuery(tenantSuperAdminId)}`,
      { method: 'DELETE' },
    );
    invalidarCacheConfiguracionFormularios();
    return (resp?.data ?? { id, eliminada: true }) as { id: string; eliminada: boolean };
  },

  async guardarParametrizacionTarjeta(body: {
    rutaIds: string[];
    tenantSuperAdminId: string;
    tarjetaConfig: {
      tab?: string | null;
      moduloPath?: string | null;
      tituloModulo?: string | null;
      descripcionModulo?: string | null;
      iconKey?: string | null;
      orden?: number;
    };
  }): Promise<{ upserted: number }> {
    const resp = await apiFetch('/api/inventario/config/tarjetas/parametrizacion', {
      method: 'PUT',
      body,
    });
    invalidarCacheConfiguracionFormularios();
    return (resp?.data ?? { upserted: 0 }) as { upserted: number };
  },

  async aplicarFormulariosAutorizacion(body: {
    rutaIds: string[];
    tenantIds: string[];
    usuarioIds: string[];
    tenantSuperAdminId?: string;
    /** DIOS: varias ramas SA; valida usuarios contra la union de ramas. */
    tenantSuperAdminIds?: string[];
    tarjetaConfig?: {
      tab?: string | null;
      moduloPath?: string | null;
      tituloModulo?: string | null;
      descripcionModulo?: string | null;
      iconKey?: string | null;
    };
  }): Promise<{ actualizadas: number; resultados: Array<{ rutaId: string; ok: boolean; error?: string }> }> {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);
    try {
      const resp = await apiFetch('/api/inventario/config/formularios-autorizacion', {
        method: 'PUT',
        body,
        signal: controller.signal,
      });
      invalidarCacheConfiguracionFormularios();
      return {
        actualizadas: Number(resp?.actualizadas ?? 0),
        resultados: Array.isArray(resp?.resultados) ? resp.resultados : [],
      };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error('El guardado continúa tardando más de lo esperado. La interfaz fue liberada; actualiza los datos antes de reintentar.');
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  },

  /**
   * POST /api/inventario/periodos/cerrar
   * Parámetros: periodo YYYY-MM. Respuesta: periodosCerrados (arreglo).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: presentation/pages/admin/components/hooks/useConfigFicales.ts y hooks/useInventario.ts (vía props).
   */
  async cerrarPeriodo(periodo: string): Promise<string[]> {
    const resp = await apiFetch('/api/inventario/periodos/cerrar', {
      method: 'POST',
      body: { periodo },
    });
    return (resp?.periodosCerrados ?? []) as string[];
  },

  /**
   * GET /api/inventario/stock
   * Parámetros: sku y bodega. Respuesta: data (saldo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: NO EXISTE consumidor.
   */
  async obtenerStock(params: { sku: string; bodega: string }): Promise<InventarioSaldo> {
    const resp = await apiFetch(`/api/inventario/stock${buildQuery(params)}`, { method: 'GET' });
    return resp?.data as InventarioSaldo;
  },

  /**
   * GET /api/inventario/kardex
   * Parámetros: sku?, bodega?, page, limit. Respuesta: { data, total }.
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/useInventario.ts.
   */
  async listarKardexPaginado(params: { sku?: string; bodega?: string; page: number; limit: number }): Promise<{ data: InventarioMovimiento[]; total: number }> {
    const resp = await apiFetch(`/api/inventario/kardex${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as InventarioMovimiento[];
    return { data, total: Number(resp?.total ?? data.length) };
  },

  /**
   * GET /api/inventario/kardex
   * Parámetros: sku?, bodega?, limit?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/useInventario.ts.
   */
  async listarKardex(params: { sku?: string; bodega?: string; limit?: number }): Promise<InventarioMovimiento[]> {
    const resp = await apiFetch(`/api/inventario/kardex${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioMovimiento[];
  },

  async exportarKardexExcel(params: { sku?: string; bodega?: string; desde?: string; hasta?: string }): Promise<void> {
    const response = await apiFetch(
      `/api/inventario/reportes/exportar/kardex${buildQuery(params)}`,
      { method: 'GET', responseType: 'raw' },
    ) as Response;
    if (!response.ok) {
      let msg = 'No se pudo exportar el kardex.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const skuLabel = String(params.sku || 'todos').trim().toUpperCase();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kardex-${skuLabel}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * GET /api/inventario/ledger/by-invoice/{invoiceId}
   * Parámetros: invoiceId. Respuesta: data (movimientos y documento).
   * Errores: propaga 400, 401, 403, 500 y red; sin caché.
   * Lo usan: hooks/inventario/useConciliacionLedger.ts.
   */
  async obtenerLedgerPorInvoice(invoiceId: string): Promise<LedgerByInvoiceResponse> {
    const resp = await apiFetch(`/api/inventario/ledger/by-invoice/${encodeURIComponent(invoiceId)}`, { method: 'GET' });
    return resp?.data as LedgerByInvoiceResponse;
  },

  async listarComprobantesContables(
    params: { page?: number; limit?: number; q?: string; anio?: number; mes?: number } = {},
  ): Promise<InventarioComprobantesContablesPage> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables${buildQuery(params)}`,
      { method: 'GET' },
    );
    return {
      data: Array.isArray(resp?.data) ? resp.data as InventarioComprobanteContable[] : [],
      total: Number(resp?.total || 0),
      page: Number(resp?.page || params.page || 1),
      limit: Number(resp?.limit || params.limit || 20),
    };
  },

  /** Asientos del periodo (año y mes en hora Colombia) para el visualizador contable. */
  /** GET /api/inventario/config/visor-contable. Lo usa: hooks/useVisorContable.ts. */
  async obtenerVisorContable(): Promise<VisorContable> {
    const resp = await apiFetch('/api/inventario/config/visor-contable', { method: 'GET' });
    return resp?.data as VisorContable;
  },

  /** PUT /api/inventario/config/visor-contable. Propaga 400, 401, 403 y 409. Lo usa: hooks/useVisorContable.ts. */
  async guardarVisorContable(parametros: VisorContableParametros): Promise<VisorContable> {
    const resp = await apiFetch('/api/inventario/config/visor-contable', { method: 'PUT', body: parametros });
    return resp?.data as VisorContable;
  },

  async listarAsientosContables(
    params: { vista: VistaAsientos; page?: number; limit?: number; q?: string } & FiltroPeriodoContable,
  ): Promise<AsientosPage> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables${buildQuery({ ...params })}`,
      { method: 'GET' },
    );
    return {
      data: Array.isArray(resp?.data) ? resp.data as AsientosPage['data'] : [],
      total: Number(resp?.total || 0),
      page: Number(resp?.page || params.page || 1),
      limit: Number(resp?.limit || params.limit || 50),
      resumen: (resp?.resumen || { totalAsientos: 0 }) as AsientosPage['resumen'],
      pendientes: Array.isArray(resp?.pendientes) ? resp.pendientes as AsientosPage['pendientes'] : [],
    };
  },

  async previewSiguienteNumeroComprobante(codigo: string): Promise<SiguienteNumeroComprobantePreview> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables/siguiente-numero${buildQuery({ codigo })}`,
      { method: 'GET' }
    );
    return resp?.data as SiguienteNumeroComprobantePreview;
  },

  async crearComprobanteContable(payload: CrearComprobanteContablePayload): Promise<InventoryLedgerMovement> {
    const resp = await apiFetch('/api/inventario/config/comprobantes-contables', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as InventoryLedgerMovement;
  },

  /**
   * POST /api/inventario/movimientos/entrada
   * Parámetros: MovimientoPayload. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarEntrada(payload: MovimientoPayload): Promise<InventarioMovimiento> {
    const resp = await apiFetch('/api/inventario/movimientos/entrada', { method: 'POST', body: payload });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * POST /api/inventario/movimientos/salida
   * Parámetros: MovimientoPayload. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarSalida(payload: MovimientoPayload): Promise<InventarioMovimiento> {
    const resp = await apiFetch('/api/inventario/movimientos/salida', { method: 'POST', body: payload });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * POST /api/inventario/movimientos/reversion/{id}
   * Parámetros: id y documentoRelacionado?. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: NO EXISTE consumidor.
   */
  async registrarReversion(id: string, documentoRelacionado?: DocumentoRelacionado): Promise<InventarioMovimiento> {
    const resp = await apiFetch(`/api/inventario/movimientos/reversion/${id}`, {
      method: 'POST',
      body: documentoRelacionado ? { documentoRelacionado } : {},
    });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * Endpoint: GET /api/inventario/tipos-movimiento
   * Parámetros: naturaleza opcional (query)
   * Respuesta: InventarioTipoMovimiento[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: NO EXISTE consumidor
   */
  async listarTiposMovimiento(params: { naturaleza?: 'ENTRADA' | 'SALIDA' } = {}): Promise<InventarioTipoMovimiento[]> {
    const resp = await apiFetch(`/api/inventario/tipos-movimiento${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoMovimiento[];
  },

  /**
   * Endpoint: GET /api/inventario/tipos-movimiento/admin
   * Parámetros: ninguno
   * Respuesta: InventarioTipoMovimiento[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario, hooks/inventario/useCausalAjusteForm, hooks/inventario/useCausalesAjusteCatalogo, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarTiposMovimientoAdmin(): Promise<InventarioTipoMovimiento[]> {
    const resp = await apiFetch('/api/inventario/tipos-movimiento/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoMovimiento[];
  },

  /**
   * Endpoint: POST /api/inventario/tipos-movimiento
   * Parámetros: codigo, nombre, naturaleza, descripcion, estado
   * Respuesta: InventarioTipoMovimiento
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearTipoMovimiento(payload: Omit<InventarioTipoMovimiento, '_id'>): Promise<InventarioTipoMovimiento> {
    const resp = await apiFetch('/api/inventario/tipos-movimiento', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoMovimiento;
  },

  /**
   * Endpoint: PUT /api/inventario/tipos-movimiento/{id}
   * Parámetros: id (ruta) y campos
   * Respuesta: InventarioTipoMovimiento
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async actualizarTipoMovimiento(
    id: string,
    payload: Partial<Omit<InventarioTipoMovimiento, '_id'>>
  ): Promise<InventarioTipoMovimiento> {
    const resp = await apiFetch(`/api/inventario/tipos-movimiento/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioTipoMovimiento;
  },

  /**
   * Endpoint: DELETE /api/inventario/tipos-movimiento/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarTipoMovimiento(id: string): Promise<void> {
    await apiFetch(`/api/inventario/tipos-movimiento/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/unidades-medida
   * Parámetros: ninguno
   * Respuesta: InventarioUnidadMedida[] (activas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useGestionProductos
   */
  async listarUnidadesMedida(): Promise<InventarioUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/unidades-medida', { method: 'GET' });
    return (resp?.data ?? []) as InventarioUnidadMedida[];
  },

  /**
   * Endpoint: GET /api/inventario/unidades-medida/admin
   * Parámetros: ninguno
   * Respuesta: InventarioUnidadMedida[] (todas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async listarUnidadesMedidaAdmin(): Promise<InventarioUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/unidades-medida/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioUnidadMedida[];
  },

  /**
   * Endpoint: GET /api/inventario/tipos-unidad-medida/admin (usa la variante de administración)
   * Parámetros: ninguno
   * Respuesta: InventarioTipoUnidadMedida[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async listarTiposUnidadMedida(): Promise<InventarioTipoUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/tipos-unidad-medida/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoUnidadMedida[];
  },

  /**
   * Endpoint: POST /api/inventario/tipos-unidad-medida
   * Parámetros: codigo, nombre, descripcion
   * Respuesta: InventarioTipoUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearTipoUnidadMedida(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
  }): Promise<InventarioTipoUnidadMedida> {
    const resp = await apiFetch('/api/inventario/tipos-unidad-medida', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoUnidadMedida;
  },

  /**
   * Endpoint: POST /api/inventario/unidades-medida
   * Parámetros: unidad sin _id
   * Respuesta: InventarioUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearUnidadMedida(payload: Omit<InventarioUnidadMedida, '_id'>): Promise<InventarioUnidadMedida> {
    const resp = await apiFetch('/api/inventario/unidades-medida', { method: 'POST', body: payload });
    return resp?.data as InventarioUnidadMedida;
  },

  /**
   * Endpoint: PUT /api/inventario/unidades-medida/{id}
   * Parámetros: id (ruta) y campos
   * Respuesta: InventarioUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario (guardar e inactivar)
   */
  async actualizarUnidadMedida(
    id: string,
    payload: Partial<Omit<InventarioUnidadMedida, '_id'>>
  ): Promise<InventarioUnidadMedida> {
    const resp = await apiFetch(`/api/inventario/unidades-medida/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioUnidadMedida;
  },

  /**
   * Endpoint: DELETE /api/inventario/unidades-medida/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarUnidadMedida(id: string): Promise<void> {
    await apiFetch(`/api/inventario/unidades-medida/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/compras/proveedores
   * Parámetros: ninguno
   * Respuesta: InventarioProveedor[] (activos, sin paginar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts, presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts, presentation/pages/admin/Proveedores.tsx (directo desde el componente), ParametrizacionContable/hooks/useReglasContablesParametrizacion.ts y services/compras/catalogosDevolucionService.ts
   */
  async listarProveedoresCompra(): Promise<InventarioProveedor[]> {
    const resp = await apiFetch('/api/inventario/compras/proveedores', { method: 'GET' });
    return listaDesdeResp<InventarioProveedor>(resp);
  },

  /**
   * Responsabilidades fiscales DIAN (Lista 48 del RUT) asignadas al proveedor.
   * Endpoint: GET /api/inventario/compras/proveedores/{id}/responsabilidades
   * Parámetros: proveedorId (ruta, codificado)
   * Respuesta: Array<{ responsabilidadCodigo, nombre }>
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts y presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx (directo desde el componente)
   */
  async listarResponsabilidadesProveedor(
    proveedorId: string
  ): Promise<Array<{ responsabilidadCodigo: string; nombre: string }>> {
    const resp = await apiFetch(
      `/api/inventario/compras/proveedores/${encodeURIComponent(proveedorId)}/responsabilidades`,
      { method: 'GET' }
    );
    return (resp?.data ?? []) as Array<{ responsabilidadCodigo: string; nombre: string }>;
  },

  /**
   * Reemplaza el set de responsabilidades fiscales DIAN del proveedor (códigos del catálogo).
   * Endpoint: PUT /api/inventario/compras/proveedores/{id}/responsabilidades
   * Parámetros: proveedorId (ruta) y responsabilidades (cuerpo)
   * Respuesta: { msg }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx (directo desde el componente)
   */
  async guardarResponsabilidadesProveedor(
    proveedorId: string,
    responsabilidades: string[]
  ): Promise<{ msg?: string }> {
    const resp = await apiFetch(
      `/api/inventario/compras/proveedores/${encodeURIComponent(proveedorId)}/responsabilidades`,
      { method: 'PUT', body: { responsabilidades } }
    );
    return { msg: resp?.msg };
  },

  /**
   * Endpoint: GET /api/inventario/compras/proveedores/tipos
   * Parámetros: ninguno
   * Respuesta: InventarioTipoProveedor[]
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts y services/compras/catalogosDevolucionService.ts
   */
  async listarTiposProveedor(): Promise<InventarioTipoProveedor[]> {
    const resp = await apiFetch('/api/inventario/compras/proveedores/tipos', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoProveedor[];
  },

  /**
   * Endpoint: POST /api/inventario/compras/proveedores/tipos
   * Parámetros: payload { codigo?, nombre, descripcion? }
   * Respuesta: InventarioTipoProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async crearTipoProveedor(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
  }): Promise<InventarioTipoProveedor> {
    const resp = await apiFetch('/api/inventario/compras/proveedores/tipos', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoProveedor;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/proveedores/tipos/{id}
   * Parámetros: id (ruta) y payload parcial
   * Respuesta: InventarioTipoProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async actualizarTipoProveedor(
    id: string,
    payload: Partial<Pick<InventarioTipoProveedor, 'codigo' | 'nombre' | 'descripcion' | 'estado'>>
  ): Promise<InventarioTipoProveedor> {
    const resp = await apiFetch(`/api/inventario/compras/proveedores/tipos/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioTipoProveedor;
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/proveedores/tipos/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async eliminarTipoProveedor(id: string): Promise<void> {
    await apiFetch(`/api/inventario/compras/proveedores/tipos/${id}`, { method: 'DELETE' });
  },

  /**
   * GET /api/inventario/compras/ordenes?page&limit — una página de órdenes con el total.
   * Endpoint: GET /api/inventario/compras/ordenes?page&limit&sku
   * Parámetros: page, limit, sku?
   * Respuesta: { data: InventarioOrdenCompra[], total }
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async listarOrdenesCompraPaginado(params: { page: number; limit: number; sku?: string }): Promise<{ data: InventarioOrdenCompra[]; total: number }> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as InventarioOrdenCompra[];
    return { data, total: Number(resp?.total ?? data.length) };
  },

  /**
   * TODAS las órdenes (para selectores y validaciones), recorriendo las páginas hasta completar el total: sin truncar en silencio.
   * Endpoint: GET /api/inventario/compras/ordenes?page&limit=100 (en cascada hasta completar el total)
   * Parámetros: ninguno
   * Respuesta: InventarioOrdenCompra[] completas
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async listarOrdenesCompraCompletas(): Promise<InventarioOrdenCompra[]> {
    const todas: InventarioOrdenCompra[] = [];
    for (let page = 1; ; page += 1) {
      const respuesta = await this.listarOrdenesCompraPaginado({ page, limit: 100 });
      todas.push(...respuesta.data);
      if (!respuesta.data.length || todas.length >= respuesta.total) return todas;
    }
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes
   * Parámetros: limit?, sku?
   * Respuesta: InventarioOrdenCompra[] (sin paginar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async listarOrdenesCompra(params: { limit?: number; sku?: string } = {}): Promise<InventarioOrdenCompra[]> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes${buildQuery(params)}`, { method: 'GET' });
    return listaDesdeResp<InventarioOrdenCompra>(resp);
  },

  /**
   * GET /api/inventario/compras/ordenes/:id/revision — revisión de solo lectura: proveedor de la orden vs kardex.
   * Endpoint: GET /api/inventario/compras/ordenes/{id}/revision
   * Parámetros: id (ruta)
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async revisarOrdenCompra(id: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/revision`, { method: 'GET' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * POST /api/inventario/compras/ordenes/:id/sincronizar-proveedor — sin cuerpo: no cambia datos ni proveedor.
   * Devuelve la revisión y el backend emite el refresco de stock, movimientos y comprobantes.
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/sincronizar-proveedor
   * Parámetros: id (ruta), sin cuerpo
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async sincronizarProveedorOrdenCompra(id: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/sincronizar-proveedor`, { method: 'POST' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/movimientos/:movimientoId/revision — misma revisión desde un movimiento de kardex.
   * Endpoint: GET /api/inventario/compras/movimientos/{movimientoId}/revision
   * Parámetros: movimientoId (ruta)
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async revisarMovimientoCompra(movimientoId: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/movimientos/${movimientoId}/revision`, { method: 'GET' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/ordenes/:id
   * Endpoint: GET /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta)
   * Respuesta: InventarioOrdenCompra con tarifa vigente por línea
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts, presentation/pages/admin/components/InventarioComprobanteEntradaParamModal.tsx y presentation/pages/admin/components/InventarioOrdenCompraDetallesModal.tsx (directo desde los componentes)
   */
  async obtenerOrdenCompra(id: string): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'GET' });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/ordenes/:id/conciliacion
   * Endpoint: GET /api/inventario/compras/ordenes/{id}/conciliacion
   * Parámetros: id (ruta)
   * Respuesta: reporte de conciliación (sin tipar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async obtenerConciliacionOrdenCompra(id: string): Promise<unknown> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/conciliacion`, { method: 'GET' });
    return resp?.data;
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes/siguiente-numero
   * Parámetros: ninguno
   * Respuesta: { year, secuencial, numeroOrden } (vista previa, no reserva)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async obtenerSiguienteNumeroOrdenCompra(): Promise<SiguienteNumeroOrdenCompra> {
    const resp = await apiFetch('/api/inventario/compras/ordenes/siguiente-numero', { method: 'GET' });
    return resp?.data as SiguienteNumeroOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes
   * Parámetros: payload de la orden (proveedor, concepto, remisión o factura, items)
   * Respuesta: InventarioOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async crearOrdenCompra(payload: {
    numeroRemision?: string;
    numeroFacturaElectronico?: string;
    concepto: string;
    justificacion?: string;
    proveedor: { id?: string; nombre: string; nit: string };
    items: OrdenCompraItemLinea[];
  }): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch('/api/inventario/compras/ordenes', { method: 'POST', body: payload });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/importar-json
   * Parámetros: archivo (multipart, campo archivo)
   * Respuesta: { total, ordenes }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 409, 413, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async importarOrdenesCompraJson(archivo: File): Promise<{
    total: number;
    ordenes: InventarioOrdenCompra[];
  }> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    const resp = await apiFetch('/api/inventario/compras/ordenes/importar-json', {
      method: 'POST',
      body: formData,
    });
    return {
      total: Number(resp?.total || 0),
      ordenes: Array.isArray(resp?.ordenes) ? resp.ordenes as InventarioOrdenCompra[] : [],
    };
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes/importar-json/plantilla?formato
   * Parámetros: formato xlsx o json
   * Respuesta: void (descarga el archivo en el navegador)
   * Errores: lanza Error con el msg del servidor si la respuesta no es ok (400, 401, 403, 500). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async descargarPlantillaImportacionOrdenes(formato: 'xlsx' | 'json'): Promise<void> {
    const response = await apiFetch(
      `/api/inventario/compras/ordenes/importar-json/plantilla?formato=${formato}`,
      { method: 'GET', responseType: 'raw' },
    ) as Response;
    if (!response.ok) {
      let msg = 'No se pudo descargar la plantilla.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plantilla-ordenes-compra.${formato}`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Endpoint: PUT /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta) y payload con justificacion
   * Respuesta: InventarioOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async actualizarOrdenCompra(
    id: string,
    payload: {
      numeroRemision?: string;
      numeroFacturaElectronico?: string;
      justificacion: string;
      proveedor: { nombre: string; nit: string };
      items: OrdenCompraItemLinea[];
    }
  ): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/confirmar
   * Parámetros: id (ruta)
   * Respuesta: { orden, comprobanteContable }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/InventarioOrdenCompraDetallesModal.tsx (directo desde el componente)
   */
  async confirmarOrdenCompra(id: string): Promise<{
    orden: InventarioOrdenCompra;
    comprobanteContable: {
      numero: string;
      tipo: string;
      documentoSoporteId?: string | null;
      comprobanteId: string;
      totalMovimientos: number;
    };
  }> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/confirmar`, { method: 'POST' });
    return resp?.data as {
      orden: InventarioOrdenCompra;
      comprobanteContable: {
        numero: string;
        tipo: string;
        documentoSoporteId?: string | null;
        comprobanteId: string;
        totalMovimientos: number;
      };
    };
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta) y cuerpo { justificacion, confirmarCasoOmiso? }
   * Respuesta: EliminarOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async eliminarOrdenCompra(id: string, payload: { justificacion: string; confirmarCasoOmiso?: boolean }): Promise<EliminarOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'DELETE', body: payload });
    return resp?.data as EliminarOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/recepciones
   * Parámetros: id de la orden (ruta) y payload del comprobante
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/InventarioComprobanteEntradaParamModal.tsx (directo desde el componente) y services/inventario/inventarioMovimientosService.ts
   */
  async registrarRecepcionOrdenCompra(
    id: string,
    payload: RecepcionOrdenCompraPayload
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/recepciones`, { method: 'POST', body: payload });
    return resp?.data as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/confirmar
   * Parámetros: recepcionId (ruta) y cuerpo opcional (el backend lo ignora: /confirmar nunca mueve kardex)
   * Respuesta: RecepcionOrdenCompraResponse con msg del servidor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/components/InventarioComprobanteEntradaModal.tsx (directo desde el componente)
   */
  async confirmarRecepcionOrdenCompra(
    recepcionId: string,
    payload: { estado?: boolean; confirmar?: boolean; aplicarKardex?: boolean } = {}
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/confirmar`, {
      method: 'POST',
      body: payload,
    });
    const data = (resp?.data || {}) as RecepcionOrdenCompraResponse;
    return {
      ...data,
      aplicoKardex: data.aplicoKardex,
      msg: typeof resp?.msg === 'string' ? resp.msg : data.msg,
    };
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/kardex
   * Parámetros: recepcionId (ruta)
   * Respuesta: RecepcionOrdenCompraResponse con msg del servidor (mueve stock y ledger)
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: services/inventario/inventarioMovimientosService.ts
   */
  async registrarKardexRecepcionOrdenCompra(
    recepcionId: string,
    payload: { estado?: boolean; confirmar?: boolean; aplicarKardex?: boolean } = {}
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/kardex`, {
      method: 'POST',
      body: payload,
    });
    const data = (resp?.data || {}) as RecepcionOrdenCompraResponse;
    return { ...data, msg: typeof resp?.msg === 'string' ? resp.msg : data.msg };
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/anular
   * Parámetros: recepcionId (ruta) y justificacion (cuerpo, mínimo 5 caracteres)
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts y presentation/pages/admin/components/InventarioComprobanteEntradaModal.tsx (directo desde el componente)
   */
  async anularRecepcionOrdenCompra(
    recepcionId: string,
    justificacion: string
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/anular`, {
      method: 'POST',
      body: { justificacion },
    });
    return (resp?.data || {}) as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/proveedores
   * Parámetros: payload del proveedor (nombre, nit y opcionales)
   * Respuesta: InventarioProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 500, 503 y red); un NIT repetido llega como 400. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async crearProveedorCompra(payload: {
    nombre: string;
    nit: string;
    correo?: string;
    telefono?: string;
    direccion?: string;
    aplicaIva?: boolean;
    tipoProveedorId?: string;
    paisId?: string;
    departamentoId?: string;
    ciudadId?: string;
    /** Códigos DIAN (Lista 48). El backend los persiste en la misma transacción. Vacío/ausente = sin cambios. */
    responsabilidadesFiscales?: string[];
  }): Promise<InventarioProveedor> {
    const resp = await apiFetch('/api/inventario/compras/proveedores', { method: 'POST', body: payload });
    return resp?.data as InventarioProveedor;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/recepciones/{recepcionId}
   * Parámetros: recepcionId (ruta) y payload { items }
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts
   */
  async actualizarComprobanteEntradaPendiente(
    recepcionId: string,
    payload: { items: Array<{ ordenItemIndex?: number | null; sku: string; cantidadRecibida: number }> },
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${encodeURIComponent(recepcionId)}`, {
      method: 'PUT',
      body: payload,
    });
    return (resp?.data || {}) as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/proveedores/{id}
   * Parámetros: id (ruta) y payload del proveedor
   * Respuesta: InventarioProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async actualizarProveedorCompra(id: string, payload: {
    nombre: string; nit: string; correo?: string; telefono?: string; direccion?: string;
    aplicaIva?: boolean; tipoProveedorId?: string; paisId?: string; departamentoId?: string; ciudadId?: string;
    /** Códigos DIAN (Lista 48). El backend los persiste en la misma transacción. Vacío/ausente = sin cambios. */
    responsabilidadesFiscales?: string[];
  }): Promise<InventarioProveedor> {
    const resp = await apiFetch(`/api/inventario/compras/proveedores/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioProveedor;
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/proveedores/{id}
   * Parámetros: id (ruta)
   * Respuesta: void (borrado lógico)
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async eliminarProveedorCompra(id: string): Promise<void> {
    await apiFetch(`/api/inventario/compras/proveedores/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/bodegas
   * Parámetros: ninguno
   * Respuesta: BodegaInventario[] (activas e inactivas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario (carga inicial y evento de socket "bodegas")
   */
  async listarBodegas(): Promise<BodegaInventario[]> {
    const resp = await apiFetch('/api/inventario/bodegas', { method: 'GET' });
    return (resp?.data ?? []) as BodegaInventario[];
  },

  /**
   * Endpoint: POST /api/inventario/bodegas
   * Parámetros: nombre, descripcion, departamentoId, ciudadId, municipiosSubnodo
   * Respuesta: BodegaInventario
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearBodega(payload: {
    nombre: string;
    descripcion?: string;
    departamentoId?: string;
    ciudadId?: string;
    municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
  }): Promise<BodegaInventario> {
    const resp = await apiFetch('/api/inventario/bodegas', { method: 'POST', body: payload });
    return resp?.data as BodegaInventario;
  },

  /**
   * Endpoint: PUT /api/inventario/bodegas/{id}
   * Parámetros: id (ruta) y campos a cambiar
   * Respuesta: BodegaInventario
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async actualizarBodega(
    id: string,
    payload: {
      nombre?: string;
      descripcion?: string;
      departamentoId?: string;
      ciudadId?: string;
      municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
      estado?: boolean;
    }
  ): Promise<BodegaInventario> {
    const resp = await apiFetch(`/api/inventario/bodegas/${id}`, { method: 'PUT', body: payload });
    return resp?.data as BodegaInventario;
  },

  /**
   * Endpoint: DELETE /api/inventario/bodegas/{id}
   * Parámetros: id (ruta, codificado)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarBodega(id: string): Promise<void> {
    await apiFetch(`/api/inventario/bodegas/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  /**
   * GET /api/inventario/ajustes/comprobantes-entrada
   * Parámetros: limit?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/inventario/useComprobantesEntradaAjuste.ts.
   */
  async listarComprobantesEntradaAjustes(limit?: number): Promise<ComprobanteEntradaAjuste[]> {
    const resp = await apiFetch(`/api/inventario/ajustes/comprobantes-entrada${buildQuery({ limit })}`, { method: 'GET' });
    return (resp?.data ?? []) as ComprobanteEntradaAjuste[];
  },

  /**
   * Comprobantes aprobados con kardex confirmado y stock disponible (salidas / traslados).
   * Endpoint: GET /api/inventario/compras/comprobantes-entrada?limit
   * Parámetros: limit? (no envía page)
   * Respuesta: ComprobanteEntradaAjuste[]
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts (varias recargas: carga inicial, eventos de socket y tras cada escritura) y hooks/compras/useDevolucionesCompra.ts
   */
  async listarComprobantesEntradaMovimientos(limit?: number): Promise<ComprobanteEntradaAjuste[]> {
    const resp = await apiFetch(`/api/inventario/compras/comprobantes-entrada${buildQuery({ limit })}`, { method: 'GET' });
    return (resp?.data ?? []) as ComprobanteEntradaAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/compras/recepciones/{recepcionId}/detalle
   * Parámetros: recepcionId (ruta, codificado)
   * Respuesta: ComprobanteEntradaDetalle
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: solo comparte la petición en curso del mismo id (sin caché posterior).
   * La usan: hooks/useInventario.ts, hooks/compras/useDevolucionesCompra.ts, presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts y presentation/pages/admin/components/InventarioReporteKardexModal.tsx (directo desde el componente)
   */
  async obtenerDetalleComprobanteEntrada(recepcionId: string): Promise<ComprobanteEntradaDetalle> {
    const id = String(recepcionId || '').trim();
    const existente = detalleComprobanteEnCurso.get(id);
    if (existente) return existente;

    const solicitud = apiFetch(`/api/inventario/compras/recepciones/${encodeURIComponent(id)}/detalle`, {
      method: 'GET',
    }).then((resp) => resp?.data as ComprobanteEntradaDetalle);
    detalleComprobanteEnCurso.set(id, solicitud);
    try {
      return await solicitud;
    } finally {
      if (detalleComprobanteEnCurso.get(id) === solicitud) detalleComprobanteEnCurso.delete(id);
    }
  },

  /**
   * POST /api/inventario/movimientos/traslado
   * Parámetros: sku, bodegas, cantidad y documentoRelacionado. Respuesta: { salida, entrada }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarTraslado(payload: {
    sku: string;
    bodegaOrigen: string;
    bodegaDestino: string;
    cantidad: number;
    tipoMovimientoConfigId?: string;
    motivo?: string;
    documentoRelacionado?: { tipo: string; numero: string };
  }): Promise<{ salida: InventarioMovimiento; entrada: InventarioMovimiento }> {
    const resp = await apiFetch('/api/inventario/movimientos/traslado', { method: 'POST', body: payload });
    return resp?.data as { salida: InventarioMovimiento; entrada: InventarioMovimiento };
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos
   * Parámetros: ninguno
   * Respuesta: InventarioTipoAjuste[] (solo activos)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: solo listarTodosTiposAjuste
   */
  async listarTiposAjuste(): Promise<InventarioTipoAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos/admin
   * Parámetros: ninguno
   * Respuesta: InventarioTipoAjuste[] (activos e inactivos)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteSelect, hooks/inventario/useTiposAjusteCatalogo, components/InventarioAjustesTab (llamada directa, pendiente de mover)
   */
  async listarTiposAjusteAdmin(): Promise<InventarioTipoAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos y GET /api/inventario/ajustes/tipos/admin en paralelo
   * Parámetros: ninguno
   * Respuesta: unión por código ordenada por nombre; solo falla si fallan ambas
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: NO EXISTE consumidor
   */
  async listarTodosTiposAjuste(): Promise<InventarioTipoAjuste[]> {
    const resultados = await Promise.allSettled([
      this.listarTiposAjuste(),
      this.listarTiposAjusteAdmin(),
    ]);
    const exitosos = resultados
      .filter((resultado): resultado is PromiseFulfilledResult<InventarioTipoAjuste[]> =>
        resultado.status === 'fulfilled')
      .flatMap((resultado) => resultado.value);

    if (exitosos.length === 0) {
      const rechazado = resultados.find(
        (resultado): resultado is PromiseRejectedResult => resultado.status === 'rejected',
      );
      throw rechazado?.reason ?? new Error('No se pudieron cargar los tipos de ajuste.');
    }

    const porCodigo = new Map<string, InventarioTipoAjuste>();
    for (const tipo of exitosos) {
      const codigo = String(tipo?.codigo || '').trim().toUpperCase();
      if (!codigo) continue;
      porCodigo.set(codigo, { ...porCodigo.get(codigo), ...tipo, codigo });
    }
    return [...porCodigo.values()].sort((a, b) =>
      String(a.nombre || a.codigo).localeCompare(String(b.nombre || b.codigo), 'es'),
    );
  },

  /**
   * Endpoint: POST /api/inventario/ajustes/tipos
   * Parámetros: codigo, nombre, direccion, descripcion, estado
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteForm
   */
  async crearTipoAjuste(payload: {
    codigo?: string;
    nombre: string;
    direccion: TipoAjuste;
    descripcion?: string;
    tipoMovimientoId: string;
    estado?: boolean;
  }): Promise<InventarioApiResult<InventarioTipoAjuste>> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos', { method: 'POST', body: payload }) as ApiResponsePayload<InventarioTipoAjuste>;
    return { data: resp.data as InventarioTipoAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: PUT /api/inventario/ajustes/tipos/{codigo}
   * Parámetros: codigo (ruta) y campos a cambiar
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteForm
   */
  async actualizarTipoAjuste(
    codigo: string,
    payload: {
      nombre?: string;
      direccion?: TipoAjuste;
      descripcion?: string;
      tipoMovimientoId?: string;
      estado?: boolean;
    }
  ): Promise<InventarioApiResult<InventarioTipoAjuste>> {
    const resp = await apiFetch(`/api/inventario/ajustes/tipos/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<InventarioTipoAjuste>;
    return { data: resp.data as InventarioTipoAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: DELETE /api/inventario/ajustes/tipos/{codigo}
   * Parámetros: codigo (ruta)
   * Respuesta: { data: { codigo }, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTiposAjusteCatalogo
   */
  async eliminarTipoAjuste(codigo: string): Promise<InventarioApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/ajustes/tipos/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/causales
   * Parámetros: ninguno
   * Respuesta: InventarioCausalAjuste[] (solo activas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteSelect, hooks/useInventario, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarCausalesAjuste(): Promise<InventarioCausalAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/causales', { method: 'GET' });
    return (resp?.data ?? []) as InventarioCausalAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/causales/admin
   * Parámetros: ninguno
   * Respuesta: InventarioCausalAjuste[] (todas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalesAjusteCatalogo, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarCausalesAjusteAdmin(): Promise<InventarioCausalAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/causales/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioCausalAjuste[];
  },

  /**
   * Endpoint: POST /api/inventario/ajustes/causales
   * Parámetros: codigo, nombre, descripcion, tipoMovimientoId (obligatorio en el backend, ausente del tipo TS), estado
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteForm
   */
  async crearCausalAjuste(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
    estado?: boolean;
  }): Promise<InventarioApiResult<InventarioCausalAjuste>> {
    const resp = await apiFetch('/api/inventario/ajustes/causales', { method: 'POST', body: payload }) as ApiResponsePayload<InventarioCausalAjuste>;
    return { data: resp.data as InventarioCausalAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: PUT /api/inventario/ajustes/causales/{codigo}
   * Parámetros: codigo (ruta) y campos a cambiar
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteForm
   */
  async actualizarCausalAjuste(
    codigo: string,
    payload: {
      nombre?: string;
      descripcion?: string;
      estado?: boolean;
    }
  ): Promise<InventarioApiResult<InventarioCausalAjuste>> {
    const resp = await apiFetch(`/api/inventario/ajustes/causales/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<InventarioCausalAjuste>;
    return { data: resp.data as InventarioCausalAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: DELETE /api/inventario/ajustes/causales/{codigo}
   * Parámetros: codigo (ruta)
   * Respuesta: { data: { codigo }, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalesAjusteCatalogo
   */
  async eliminarCausalAjuste(codigo: string): Promise<InventarioApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/ajustes/causales/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },

  /**
   * GET /api/inventario/ajustes
   * Parámetros: estado?, sku?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: NO EXISTE consumidor.
   */
  async listarAjustes(params: { estado?: EstadoAjuste | ''; sku?: string } = {}): Promise<AjusteInventario[]> {
    const resp = await apiFetch(`/api/inventario/ajustes${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as AjusteInventario[];
  },

  /**
   * GET /api/inventario/ajustes
   * Parámetros: estado?, sku?, page, limit. Respuesta: { data, total, pendientes }.
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/inventario/useAjustesPaginados.ts.
   */
  async listarAjustesPaginado(params: { estado?: EstadoAjuste | ''; sku?: string; page: number; limit: number }): Promise<{ data: AjusteInventario[]; total: number; pendientes: number }> {
    const resp = await apiFetch(`/api/inventario/ajustes${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as AjusteInventario[];
    return { data, total: Number(resp?.total ?? data.length), pendientes: Number(resp?.resumen?.pendientes ?? 0) };
  },

  /**
   * POST /api/inventario/ajustes
   * Parámetros: AjustePayload. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async solicitarAjuste(payload: AjustePayload): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch('/api/inventario/ajustes', { method: 'POST', body: payload }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  /**
   * POST /api/inventario/ajustes/{id}/aprobar
   * Parámetros: id. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async aprobarAjuste(id: string): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch(`/api/inventario/ajustes/${id}/aprobar`, { method: 'POST' }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  /**
   * POST /api/inventario/ajustes/{id}/rechazar
   * Parámetros: id y motivoRechazo. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async rechazarAjuste(id: string, motivoRechazo: string): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch(`/api/inventario/ajustes/${id}/rechazar`, {
      method: 'POST',
      body: { motivoRechazo },
    }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  async stockActual(params?: { bodega?: string; sku?: string; proveedorId?: string }): Promise<StockActualItem[]> {
    const resp = await apiFetch(
      `/api/inventario/reportes/stock-actual${buildQuery({
        bodega: params?.bodega,
        sku: params?.sku,
        proveedorId: params?.proveedorId,
      })}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as StockActualItem[];
  },

  /** Proveedores presentes en el stock actual, para poblar el filtro de la tabla. */
  async proveedoresStockActual(params?: { bodega?: string; sku?: string }): Promise<ProveedorStockOpcion[]> {
    const resp = await apiFetch(
      `/api/inventario/reportes/stock-actual/proveedores${buildQuery({ bodega: params?.bodega, sku: params?.sku })}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as ProveedorStockOpcion[];
  },
};

export default inventarioService;
