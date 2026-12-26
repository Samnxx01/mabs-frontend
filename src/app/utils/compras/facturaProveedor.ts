/**
 * Dominio de la factura de proveedor y de los documentos de referencia de compra: tipos, etiquetas por tipo y reglas puras
 * de presentación (opciones de referencia de una orden, prellenado del formulario y validación previa en el cliente).
 * Sin React, HTTP, router, toast ni storage: lo usan el service (adaptador HTTP), los hooks y los componentes sin arrastrar
 * el cliente HTTP por dependencia transitiva. La validación definitiva es la del backend.
 * EN: Supplier-invoice domain types and pure rules (no HTTP).
 */

/** Tipos de documento de referencia, distinguidos en los selectores. */
export type TipoDocumentoCompra = 'ORDEN_COMPRA' | 'RECEPCION_COMPRA' | 'FACTURA_PROVEEDOR' | 'FACTURA_VENTA';
/** Con qué número de la orden se relaciona la factura. */
export type TipoReferenciaOrden = 'REMISION' | 'FACTURA_ELECTRONICA';

/** Etiqueta y color de cada tipo de documento (una sola fuente para badges y grupos). */
export const TIPOS_DOCUMENTO_COMPRA: Record<TipoDocumentoCompra, { etiqueta: string; grupo: string; clase: string }> = {
  ORDEN_COMPRA: { etiqueta: 'Orden de compra', grupo: 'Órdenes de compra', clase: 'bg-sky-100 text-sky-800 border-sky-200' },
  RECEPCION_COMPRA: { etiqueta: 'Recepción', grupo: 'Recepciones de compra', clase: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  FACTURA_PROVEEDOR: { etiqueta: 'Factura de proveedor', grupo: 'Facturas de proveedor', clase: 'bg-amber-100 text-amber-800 border-amber-200' },
  // Factura de venta al cliente (invoice): se muestra para consulta; se corrige con nota electrónica de venta, no de compra.
  FACTURA_VENTA: { etiqueta: 'Factura de venta', grupo: 'Facturas de venta (cliente)', clase: 'bg-violet-100 text-violet-800 border-violet-200' },
};

/** Etiquetas de la referencia a la orden. */
export const ETIQUETAS_REFERENCIA: Record<TipoReferenciaOrden, string> = {
  REMISION: 'Remisión',
  FACTURA_ELECTRONICA: 'Factura electrónica',
};

/**
 * Clase de la factura de proveedor para la insignia: «Remisión» o «Factura electrónica» según la referencia registrada;
 * una factura importada desde el XML de la DIAN (origen XML) es siempre electrónica. Vacío en órdenes y recepciones.
 * EN: Supplier-invoice kind label (delivery note or e-invoice).
 */
export function claseFacturaProveedor(doc: Pick<DocumentoCompraVista, 'tipo' | 'referenciaTipo' | 'origen'>): string {
  if (doc.tipo !== 'FACTURA_PROVEEDOR') return '';
  if (doc.referenciaTipo) return ETIQUETAS_REFERENCIA[doc.referenciaTipo];
  return String(doc.origen || '').toUpperCase() === 'XML' ? ETIQUETAS_REFERENCIA.FACTURA_ELECTRONICA : '';
}

/** Documento de referencia listo para mostrar. */
export interface DocumentoCompraVista {
  clave: string;
  id: string;
  tipo: TipoDocumentoCompra;
  numero: string;
  ordenCompraId: string;
  numeroOrden: string;
  proveedorNombre: string;
  nitProveedor: string;
  /** Texto secundario (proveedor, remisión/FE, origen, total...). */
  detalle: string;
  totalTexto: string;
  total: number;
  fechaTexto: string;
  seleccionable: boolean;
  motivo: string;
  /** Solo órdenes: números para relacionar la factura. */
  numeroRemision: string;
  numeroFacturaElectronico: string;
  referenciaTipo: TipoReferenciaOrden | '';
  /** Solo facturas. */
  origen: string;
  tienePdf: boolean;
}

/** Documentos agrupados por tipo. */
export interface DocumentosReferencia {
  ordenes: DocumentoCompraVista[];
  recepciones: DocumentoCompraVista[];
  facturas: DocumentoCompraVista[];
  /** Facturas de venta al cliente (invoice); nunca seleccionables en una nota de compra. */
  facturasVenta: DocumentoCompraVista[];
}

/** Datos del formulario de factura de proveedor. */
export interface FacturaProveedorInput {
  ordenCompraId: string;
  referenciaTipo: TipoReferenciaOrden | '';
  numeroFactura: string;
  fechaFactura: string;
  valorTotal: string;
  cufe: string;
}

/** Factura creada, para el mensaje de éxito. */
export interface FacturaProveedorCreada {
  id: string;
  numero: string;
  origen: string;
  aviso: string;
}

/** Opciones de referencia disponibles para una orden (solo los números que tiene). Puro. */
export function opcionesReferenciaOrden(orden: DocumentoCompraVista | null): Array<{ valor: TipoReferenciaOrden; etiqueta: string }> {
  if (!orden) return [];
  const opciones: Array<{ valor: TipoReferenciaOrden; etiqueta: string }> = [];
  if (orden.numeroFacturaElectronico) opciones.push({ valor: 'FACTURA_ELECTRONICA', etiqueta: `Factura electrónica · ${orden.numeroFacturaElectronico}` });
  if (orden.numeroRemision) opciones.push({ valor: 'REMISION', etiqueta: `Remisión · ${orden.numeroRemision}` });
  return opciones;
}

/** Prellenado del formulario al elegir la orden: referencia, número (si es FE) y total de la orden. Puro. */
export function prellenarDesdeOrden(actual: FacturaProveedorInput, orden: DocumentoCompraVista | null): FacturaProveedorInput {
  if (!orden) return { ...actual, ordenCompraId: '', referenciaTipo: '' };
  const referenciaTipo = orden.referenciaTipo || opcionesReferenciaOrden(orden)[0]?.valor || '';
  return {
    ...actual,
    ordenCompraId: orden.id,
    referenciaTipo,
    numeroFactura: actual.numeroFactura || (referenciaTipo === 'FACTURA_ELECTRONICA' ? orden.numeroFacturaElectronico : ''),
    valorTotal: actual.valorTotal || (orden.total > 0 ? String(orden.total) : ''),
  };
}

/** Validación previa en el cliente (la definitiva es del backend). Devuelve el mensaje o ''. Puro. */
export function validarFacturaProveedor(f: FacturaProveedorInput, modo: 'MANUAL' | 'PDF', pdf: File | null): string {
  if (!f.ordenCompraId) return 'Seleccione la orden de compra.';
  if (!f.referenciaTipo) return 'La orden no tiene número de remisión ni de factura electrónica para relacionarla.';
  if (!f.numeroFactura.trim()) return 'Indique el número de la factura del proveedor.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fechaFactura)) return 'Indique la fecha de la factura.';
  if (!(Number(f.valorTotal) > 0)) return 'El valor total debe ser mayor que cero.';
  if (modo === 'PDF') {
    if (!pdf) return 'Anexe el PDF de la factura.';
    if (pdf.type !== 'application/pdf') return 'El archivo debe ser un PDF.';
    if (pdf.size > 10 * 1024 * 1024) return 'El PDF supera 10 MB.';
  }
  return '';
}

