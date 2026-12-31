/**
 * Tipos del documento equivalente electrónico POS (tiquete POS, Resolución DIAN 000165 de 2023) en el frontend.
 * EN: Frontend types of the DIAN POS electronic equivalent document.
 */
export type MedioPagoPos = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'OTRO';
export type EstadoDocumentoPos = 'PENDIENTE' | 'ENVIADO' | 'ACEPTADO' | 'RECHAZADO' | 'FALLIDO';

/** Línea del carrito (precio editable por el cajero, como en el POS de mostrador). */
export interface LineaCarritoPos {
  sku: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  stockDisponible: number;
}

export interface PagoPos {
  medio: MedioPagoPos;
  valor: number;
  referencia?: string;
}

/** Cuerpo exacto que acepta el backend (lista blanca). */
export interface SolicitudDocumentoPos {
  claveIdempotencia: string;
  turnoId: string;
  items: Array<{ sku: string; cantidad: number; precioUnitario: number }>;
  pagos: PagoPos[];
  terceroId?: string;
}

export interface TotalesPos {
  subtotal: number;
  iva: number;
  inc: number;
  ica: number;
  impuestos: number;
  total: number;
}

export interface ImpuestoLineaPos {
  codigoDian: string;
  nombre: string;
  tarifa: number;
  base: number;
  valor: number;
}

export interface VistaPreviaPos {
  ambiente: string;
  emisor: { nit: string; razonSocial: string };
  comprador: { numero: string; nombre: string; tipoDocumento: string };
  caja: { codigo: string; nombre: string };
  resolucion: { numeroResolucion: string; prefijo: string; rangoDesde: string; rangoHasta: string; vigenciaHasta: string };
  lineas: Array<{ codigo: string; descripcion: string; cantidad: number; precioUnitario: number; subtotal: number; impuestos: ImpuestoLineaPos[] }>;
  totales: TotalesPos;
  pagos: Array<{ medio: string; valor: number }>;
  recibido: number;
  cambio: number;
  /** Mayor que 0: los pagos no cubren el total con impuestos (la emisión lo rechaza). */
  faltante: number;
  avisos: string[];
}

export interface DocumentoPosEmitido {
  id: string;
  numero: string;
  cude: string;
  fecha: string;
  hora: string;
  consecutivoTurno: number | null;
  comprador: { numero: string; nombre: string } | null;
  totales: TotalesPos;
  recibido: number;
  cambio: number;
  estado: EstadoDocumentoPos;
  /** MANUAL: se envía con «Enviar a la DIAN»; AUTOMATICO: se envió al emitir. */
  modoEnvio: 'MANUAL' | 'AUTOMATICO';
  ambiente: string | null;
  mensaje: string | null;
  creadoEn: string | null;
}

export interface PaginaDocumentosPos {
  datos: DocumentoPosEmitido[];
  page: number;
  limite: number;
  hayMas: boolean;
}
