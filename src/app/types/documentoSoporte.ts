/**
 * Tipos del documento soporte electrónico (compras a no obligados a facturar). Sin transporte ni React.
 * EN: Electronic support document types (purchases from sellers not required to invoice).
 */
import type { Adquirente, FormaPago } from '@/app/types/facturacionServicios';

export type ProcedenciaVendedor = 'RESIDENTE' | 'NO_RESIDENTE';
/** '1' por operación; '2' acumulado semanal (anexo DS). */
export type FormaGeneracion = '1' | '2';

/** Fila del formulario: los números viajan como texto mientras se editan. */
export interface LineaSoporte {
  /** Clave local de la fila; no viaja al servidor. */
  uid: string;
  descripcion: string;
  cantidad: string;
  valorUnitario: string;
  fechaCompra: string;
  formaGeneracion: FormaGeneracion;
  tarifaIva: string;
  tarifaReteIva: string;
  tarifaReteRenta: string;
}

export interface BorradorDocumentoSoporte {
  vendedor: Adquirente | null;
  procedencia: ProcedenciaVendedor;
  lineas: LineaSoporte[];
  formaPago: FormaPago;
  fechaVencimiento: string;
  metodoPagoId: string;
  observaciones: string;
}

/** Cuerpo de `POST /api/billing/documentos-soporte` (lista exacta de campos del backend). */
export interface SolicitudDocumentoSoporte {
  claveIdempotencia: string;
  terceroId: string;
  procedencia: ProcedenciaVendedor;
  lineas: Array<{
    descripcion: string; cantidad: number; valorUnitario: number; fechaCompra: string; formaGeneracion: FormaGeneracion;
    tarifaIva: number; tarifaReteIva: number; tarifaReteRenta: number;
  }>;
  formaPago: FormaPago;
  fechaVencimiento: string | null;
  metodoPagoId: string;
  observaciones: string;
}

export interface TributoSoporte { codigoDian: string; tarifa: number; base: number; valor: number }

export interface TotalesSoporte { subtotal: number; baseGravada: number; iva: number; impuestos: number; retenciones: number; total: number }

/** Vista previa calculada por el servidor; sus importes son los que valen. */
export interface VistaPreviaSoporte {
  ambiente: string;
  comprador: { nombre: string; nit: string; dv: string };
  vendedor: { nombre: string; nit: string; dv: string; tipoDocumento: string; direccion: string; ciudad: string; pais: string; email: string };
  procedencia: string;
  resolucion: { numeroResolucion: string; prefijo: string; rangoDesde: string; rangoHasta: string; vigenciaHasta: string };
  fecha: string;
  formaPago: FormaPago;
  fechaVencimiento: string | null;
  medioPago: string;
  observaciones: string;
  lineas: Array<{
    descripcion: string; cantidad: number; precioUnitario: number; subtotal: number; fechaCompra: string; formaGeneracion: string;
    impuestos: TributoSoporte[]; retenciones: TributoSoporte[];
  }>;
  totales: TotalesSoporte;
  avisos: string[];
}

export type EstadoSoporte = 'PENDIENTE' | 'ENVIADO' | 'ACEPTADO' | 'RECHAZADO' | 'FALLIDO';

/** Documento emitido o listado. */
export interface DocumentoSoporteEmitido {
  id: string;
  numero: string;
  cuds: string;
  fecha: string;
  hora: string;
  procedencia: string;
  vendedor: { nombre: string; nit: string };
  totales: TotalesSoporte;
  estado: EstadoSoporte;
  ambiente: string | null;
  mensaje: string | null;
  creadoEn: string | null;
}

export interface PaginaDocumentosSoporte { datos: DocumentoSoporteEmitido[]; page: number; limite: number; hayMas: boolean }
