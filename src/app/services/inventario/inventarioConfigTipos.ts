/**
 * Contratos de la parametrización de inventario: valuación, monedas, estados, documentos soporte y libros fiscales. Solo tipos.
 */

import type { InventarioCausalAjuste } from './inventarioCatalogosTipos';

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
  /** Token recibido del servidor para evitar sobrescribir una revisión más reciente. */
  version?: number;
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
