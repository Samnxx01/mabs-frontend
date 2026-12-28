/** Tipos de la facturación por prestación de servicios (contrato §5 del plan). Sin transporte ni React. */
export type TratamientoIva = 'SIN_DEFINIR' | 'GRAVADO' | 'EXENTO' | 'EXCLUIDO' | 'NO_RESPONSABLE';
export type FormaPago = 'CONTADO' | 'CREDITO';

export interface ConceptoFacturacion {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  precioReferencia: number | null;
  tratamientoIva: TratamientoIva;
  reglasContables: string[];
  unidadMedidaId: string;
  codigoUnidadDian: string;
  activo: boolean;
}

/** Borrador del formulario: los números viajan como texto mientras se editan. */
export interface BorradorConcepto {
  codigo: string;
  nombre: string;
  descripcion: string;
  precioReferencia: string;
  tratamientoIva: TratamientoIva;
  reglasContables: string[];
  unidadMedidaId: string;
  codigoUnidadDian: string;
}

export interface DatosConcepto extends Omit<BorradorConcepto, 'precioReferencia' | 'unidadMedidaId'> {
  precioReferencia: number | null;
  unidadMedidaId: string | null;
}

export interface LineaServicio {
  /** Clave local de la fila; no viaja al servidor. */
  uid: string;
  conceptoId: string;
  conceptoEtiqueta: string;
  descripcion: string;
  cantidad: string;
  valorUnitario: string;
}

export interface Adquirente {
  id: string;
  nombre: string;
  documento: string;
  email: string;
}

export interface BorradorFactura {
  adquirente: Adquirente | null;
  lineas: LineaServicio[];
  formaPago: FormaPago;
  fechaVencimiento: string;
  metodoPagoId: string;
  observaciones: string;
}

export interface SolicitudFacturaServicios {
  claveIdempotencia: string;
  terceroId: string;
  lineas: Array<{ conceptoId: string; descripcion: string; cantidad: number; valorUnitario: number }>;
  formaPago: FormaPago;
  fechaVencimiento: string | null;
  metodoPagoId: string;
  observaciones: string;
}

/** Factura devuelta por el servidor; sus totales son los que valen. */
export interface FacturaEmitida {
  id: string;
  numero: string;
  cufe: string;
  subtotal: number | null;
  impuestos: number | null;
  retenciones: number | null;
  total: number | null;
  estadoTransmision: string;
}

/** Impuesto o retención de la vista previa (cálculo del servidor). */
export interface ImpuestoVistaPrevia {
  nombre: string;
  tarifa: number;
  base: number;
  valor: number;
  retencion: boolean;
}

/**
 * Factura tal como se emitiría, calculada por el servidor sin tomar consecutivo ni guardar.
 * El número y el CUFE se asignan solo al emitir.
 */
export interface VistaPreviaFactura {
  ambiente: string;
  emisor: { razonSocial: string; nit: string; dv: string };
  adquirente: { nombre: string; tipoDocumento: string; documento: string; dv: string; email: string; direccion: string; ciudad: string };
  resolucion: { numeroResolucion: string; prefijo: string; rangoDesde: string; rangoHasta: string; vigenciaHasta: string };
  fechaEmision: string;
  formaPago: FormaPago;
  fechaVencimiento: string | null;
  medioPago: string;
  observaciones: string;
  lineas: Array<{ codigo: string; descripcion: string; cantidad: number; valorUnitario: number; subtotal: number; impuestos: ImpuestoVistaPrevia[] }>;
  impuestos: ImpuestoVistaPrevia[];
  totales: { subtotal: number; impuestos: number; retenciones: number; total: number };
  avisos: string[];
}
