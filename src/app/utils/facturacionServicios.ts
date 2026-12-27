/**
 * Reglas puras de las pantallas de facturación por servicios: validación de formularios, vista previa del subtotal y armado
 * de la solicitud. No calcula impuestos ni totales: los resuelve el servidor.
 */
import type {
  BorradorConcepto, BorradorFactura, ConceptoFacturacion, DatosConcepto, LineaServicio, SolicitudFacturaServicios, TratamientoIva,
} from '@/app/types/facturacionServicios';

export const TRATAMIENTOS_IVA: Array<{ valor: TratamientoIva; etiqueta: string }> = [
  { valor: 'SIN_DEFINIR', etiqueta: 'Sin definir (no permite facturar)' },
  { valor: 'GRAVADO', etiqueta: 'Gravado' },
  { valor: 'EXENTO', etiqueta: 'Exento' },
  { valor: 'EXCLUIDO', etiqueta: 'Excluido' },
  { valor: 'NO_RESPONSABLE', etiqueta: 'No responsable' },
];

export const CODIGO_UNIDAD_DIAN_DEFECTO = '94';
/** Límites del backend para conceptos. */
export const LIMITES_CONCEPTO = { codigo: 30, nombre: 150, descripcion: 1000, reglas: 10, busqueda: 100 };

export const etiquetaTratamientoIva = (valor: string): string =>
  TRATAMIENTOS_IVA.find((t) => t.valor === valor)?.etiqueta ?? valor;

export const borradorDeConcepto = (c: ConceptoFacturacion | null): BorradorConcepto => ({
  codigo: c?.codigo ?? '',
  nombre: c?.nombre ?? '',
  descripcion: c?.descripcion ?? '',
  precioReferencia: c?.precioReferencia == null ? '' : String(c.precioReferencia),
  tratamientoIva: c?.tratamientoIva ?? 'SIN_DEFINIR',
  reglasContables: c?.reglasContables ?? [],
  unidadMedidaId: c?.unidadMedidaId ?? '',
  codigoUnidadDian: c?.codigoUnidadDian ?? CODIGO_UNIDAD_DIAN_DEFECTO,
});

const aNumero = (texto: string): number => (texto.trim() === '' ? NaN : Number(texto));

export const erroresConcepto = (b: BorradorConcepto): string[] => {
  const errores: string[] = [];
  if (!b.codigo.trim()) errores.push('El código es obligatorio.');
  else if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(b.codigo.trim().toUpperCase())) errores.push('El código solo admite letras, números, guion y guion bajo.');
  if (b.codigo.trim().length > LIMITES_CONCEPTO.codigo) errores.push(`El código admite máximo ${LIMITES_CONCEPTO.codigo} caracteres.`);
  if (b.nombre.trim().length > LIMITES_CONCEPTO.nombre) errores.push(`El nombre admite máximo ${LIMITES_CONCEPTO.nombre} caracteres.`);
  if (b.reglasContables.length > LIMITES_CONCEPTO.reglas) errores.push(`Máximo ${LIMITES_CONCEPTO.reglas} reglas contables por concepto.`);
  if (!b.nombre.trim()) errores.push('El nombre es obligatorio.');
  if (b.precioReferencia.trim() !== '' && !(aNumero(b.precioReferencia) >= 0)) errores.push('El precio de referencia no puede ser negativo.');
  if (b.tratamientoIva === 'GRAVADO' && b.reglasContables.length === 0) errores.push('Un concepto gravado necesita al menos una regla contable.');
  return errores;
};

export const datosConcepto = (b: BorradorConcepto): DatosConcepto => ({
  codigo: b.codigo.trim().toUpperCase(),
  nombre: b.nombre.trim(),
  descripcion: b.descripcion.trim(),
  precioReferencia: b.precioReferencia.trim() === '' ? null : Number(b.precioReferencia),
  tratamientoIva: b.tratamientoIva,
  reglasContables: b.reglasContables,
  unidadMedidaId: b.unidadMedidaId || null,
  codigoUnidadDian: b.codigoUnidadDian.trim().toUpperCase() || CODIGO_UNIDAD_DIAN_DEFECTO,
});

/** El backend admite menos texto en la línea que en el concepto. */
export const LIMITE_DESCRIPCION_LINEA = 500;

/** Línea precargada desde el concepto: la descripción y el valor quedan editables. */
export const lineaDesdeConcepto = (c: ConceptoFacturacion, uid: string): LineaServicio => ({
  uid,
  conceptoId: c.id,
  conceptoEtiqueta: `${c.codigo} · ${c.nombre}`,
  descripcion: (c.descripcion || c.nombre).slice(0, LIMITE_DESCRIPCION_LINEA),
  cantidad: '1',
  valorUnitario: c.precioReferencia != null && c.precioReferencia > 0 ? String(c.precioReferencia) : '',
});

export const importeLinea = (l: LineaServicio): number => {
  const importe = aNumero(l.cantidad) * aNumero(l.valorUnitario);
  return Number.isFinite(importe) && importe > 0 ? importe : 0;
};

/** Vista previa sin impuestos. */
export const subtotalPrevio = (lineas: LineaServicio[]): number => lineas.reduce((suma, l) => suma + importeLinea(l), 0);

/** Fecha de hoy en Colombia (AAAA-MM-DD), que es la fecha de emisión. */
export const hoyColombia = (ahora: Date = new Date()): string => ahora.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });

export const erroresFactura = (f: BorradorFactura, hoy: string): string[] => {
  const errores: string[] = [];
  if (!f.adquirente) errores.push('Seleccione el adquirente.');
  if (f.lineas.length === 0) errores.push('Agregue al menos un servicio.');
  f.lineas.forEach((l, i) => {
    const n = i + 1;
    if (!l.descripcion.trim()) errores.push(`Línea ${n}: escriba la descripción.`);
    if (!(aNumero(l.cantidad) > 0)) errores.push(`Línea ${n}: la cantidad debe ser mayor que cero.`);
    if (!(aNumero(l.valorUnitario) > 0)) errores.push(`Línea ${n}: el valor unitario debe ser mayor que cero.`);
  });
  if (!f.metodoPagoId) errores.push('Seleccione el medio de pago.');
  if (f.formaPago === 'CREDITO') {
    if (!f.fechaVencimiento) errores.push('El crédito exige fecha de vencimiento.');
    else if (f.fechaVencimiento < hoy) errores.push('La fecha de vencimiento no puede ser anterior a la de emisión.');
  }
  return errores;
};

/** Solo los campos del contrato: sin impuestos, totales, emisor, tenant, número ni CUFE. */
export const solicitudFactura = (f: BorradorFactura, claveIdempotencia: string): SolicitudFacturaServicios => ({
  claveIdempotencia,
  terceroId: f.adquirente?.id ?? '',
  lineas: f.lineas.map((l) => ({
    conceptoId: l.conceptoId, descripcion: l.descripcion.trim(), cantidad: Number(l.cantidad), valorUnitario: Number(l.valorUnitario),
  })),
  formaPago: f.formaPago,
  fechaVencimiento: f.formaPago === 'CREDITO' ? f.fechaVencimiento : null,
  metodoPagoId: f.metodoPagoId,
  observaciones: f.observaciones.trim(),
});

const MOTIVOS_SIN_PDF: Record<string, string> = {
  NOT_REQUESTED: 'La factura no se ha transmitido a la DIAN. El PDF se habilita cuando la DIAN la acepte.',
  PENDING: 'El envío está pendiente. El PDF se habilita cuando la DIAN acepte la factura.',
  SENT: 'La factura se envió y la DIAN aún no confirma la aceptación. Actualice el estado en unos minutos.',
  REJECTED: 'La DIAN rechazó la factura; no hay PDF. Revise el historial para conocer la causa.',
  FAILED: 'El envío falló, por lo que la DIAN no la ha aceptado. Puede reintentar la transmisión.',
};

/** null cuando el PDF está disponible; en otro caso, por qué no. */
export const motivoSinPdf = (estado: string): string | null => {
  const clave = estado.trim().toUpperCase() || 'NOT_REQUESTED';
  if (clave === 'ACCEPTED') return null;
  return MOTIVOS_SIN_PDF[clave] ?? 'El PDF solo está disponible para facturas aceptadas por la DIAN.';
};

export const puedeTransmitir = (estado: string): boolean =>
  ['', 'NOT_REQUESTED', 'FAILED', 'REJECTED'].includes(estado.trim().toUpperCase());
