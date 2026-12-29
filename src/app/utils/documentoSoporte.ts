/**
 * Reglas puras del formulario de documento soporte: valores admitidos (los mismos del backend), validación previa,
 * subtotal de referencia y armado de la solicitud. No calcula impuestos ni totales definitivos: los da el servidor.
 * Sin imports para poder probarse con `node --test`.
 * EN: Pure rules of the support document form; the server computes taxes and totals.
 */

export const TARIFAS_IVA_SOPORTE = ['0', '5', '19'];
export const TARIFAS_RETE_IVA_SOPORTE = ['0', '15', '100'];
export const TARIFA_RETE_RENTA_MAXIMA = 20;
export const LIMITES_SOPORTE = { lineas: 100, descripcion: 300, observaciones: 500 };

export const PROCEDENCIAS_SOPORTE = [
  { valor: 'RESIDENTE', etiqueta: 'Residente en Colombia' },
  { valor: 'NO_RESIDENTE', etiqueta: 'No residente (exterior)' },
];
export const FORMAS_GENERACION = [
  { valor: '1', etiqueta: 'Por operación' },
  { valor: '2', etiqueta: 'Acumulado semanal' },
];

const ETIQUETAS_ESTADO: Record<string, string> = {
  PENDIENTE: 'Pendiente de envío',
  ENVIADO: 'Enviado, sin respuesta de la DIAN',
  ACEPTADO: 'Aceptado por la DIAN',
  RECHAZADO: 'Rechazado por la DIAN',
  FALLIDO: 'El envío falló',
};
export const etiquetaEstadoSoporte = (estado: string): string => ETIQUETAS_ESTADO[estado] ?? estado;

interface LineaEntrada {
  uid: string; descripcion: string; cantidad: string; valorUnitario: string; fechaCompra: string; formaGeneracion: '1' | '2';
  tarifaIva: string; tarifaReteIva: string; tarifaReteRenta: string;
}
interface BorradorEntrada {
  vendedor: { id: string } | null;
  procedencia: 'RESIDENTE' | 'NO_RESIDENTE';
  lineas: LineaEntrada[];
  formaPago: 'CONTADO' | 'CREDITO';
  fechaVencimiento: string;
  metodoPagoId: string;
  observaciones: string;
}

const aNumero = (valor: string): number => (valor.trim() === '' ? Number.NaN : Number(valor));
const tarifa = (valor: string): number => (valor.trim() === '' ? 0 : Number(valor));

export const lineaSoporteVacia = (uid: string, hoy: string): LineaEntrada => ({
  uid, descripcion: '', cantidad: '1', valorUnitario: '', fechaCompra: hoy, formaGeneracion: '1',
  tarifaIva: '0', tarifaReteIva: '0', tarifaReteRenta: '0',
});

/** Subtotal sin impuestos para orientar; el servidor manda. */
export const subtotalSoporte = (lineas: LineaEntrada[]): number => lineas.reduce((suma, l) => {
  const importe = aNumero(l.cantidad) * aNumero(l.valorUnitario);
  return Number.isFinite(importe) && importe > 0 ? suma + Math.round(importe * 100) / 100 : suma;
}, 0);

/** Errores visibles antes de pedir la vista previa; el servidor vuelve a validar todo. */
export const erroresSoporte = (b: BorradorEntrada, hoy: string): string[] => {
  const errores: string[] = [];
  if (!b.vendedor) errores.push('Seleccione el vendedor (proveedor no obligado a facturar).');
  if (b.lineas.length === 0) errores.push('Agregue al menos una línea.');
  if (b.lineas.length > LIMITES_SOPORTE.lineas) errores.push(`Máximo ${LIMITES_SOPORTE.lineas} líneas.`);
  b.lineas.forEach((l, i) => {
    const n = i + 1;
    if (!l.descripcion.trim()) errores.push(`Línea ${n}: escriba la descripción.`);
    if (l.descripcion.length > LIMITES_SOPORTE.descripcion) errores.push(`Línea ${n}: la descripción supera ${LIMITES_SOPORTE.descripcion} caracteres.`);
    if (!(aNumero(l.cantidad) > 0)) errores.push(`Línea ${n}: la cantidad debe ser mayor que cero.`);
    if (!(aNumero(l.valorUnitario) > 0)) errores.push(`Línea ${n}: el valor unitario debe ser mayor que cero.`);
    if (!l.fechaCompra) errores.push(`Línea ${n}: indique la fecha de la compra.`);
    else if (l.fechaCompra > hoy) errores.push(`Línea ${n}: la fecha de la compra no puede ser futura.`);
    if (!TARIFAS_IVA_SOPORTE.includes(l.tarifaIva || '0')) errores.push(`Línea ${n}: el IVA debe ser 0, 5 o 19 %.`);
    if (!TARIFAS_RETE_IVA_SOPORTE.includes(l.tarifaReteIva || '0')) errores.push(`Línea ${n}: la ReteIVA debe ser 0, 15 o 100 %.`);
    if (tarifa(l.tarifaReteIva) > 0 && tarifa(l.tarifaIva) === 0) errores.push(`Línea ${n}: la ReteIVA se calcula sobre el IVA; sin IVA no aplica.`);
    const rete = tarifa(l.tarifaReteRenta);
    if (!Number.isFinite(rete) || rete < 0 || rete > TARIFA_RETE_RENTA_MAXIMA) errores.push(`Línea ${n}: la ReteRenta debe estar entre 0 y ${TARIFA_RETE_RENTA_MAXIMA} %.`);
  });
  if (!b.metodoPagoId) errores.push('Seleccione el medio de pago.');
  if (b.formaPago === 'CREDITO') {
    if (!b.fechaVencimiento) errores.push('El crédito exige fecha de vencimiento.');
    else if (b.fechaVencimiento < hoy) errores.push('La fecha de vencimiento no puede ser anterior a la de emisión.');
  }
  if (b.observaciones.length > LIMITES_SOPORTE.observaciones) errores.push(`Las observaciones superan ${LIMITES_SOPORTE.observaciones} caracteres.`);
  return errores;
};

/** Solo los campos del contrato: sin totales, comprador, tenant, número ni CUDS. */
export const solicitudSoporte = (b: BorradorEntrada, claveIdempotencia: string) => ({
  claveIdempotencia,
  terceroId: b.vendedor?.id ?? '',
  procedencia: b.procedencia,
  lineas: b.lineas.map((l) => ({
    descripcion: l.descripcion.trim(),
    cantidad: Number(l.cantidad),
    valorUnitario: Number(l.valorUnitario),
    fechaCompra: l.fechaCompra,
    formaGeneracion: l.formaGeneracion,
    tarifaIva: tarifa(l.tarifaIva),
    tarifaReteIva: tarifa(l.tarifaReteIva),
    tarifaReteRenta: tarifa(l.tarifaReteRenta),
  })),
  formaPago: b.formaPago,
  fechaVencimiento: b.formaPago === 'CREDITO' ? b.fechaVencimiento : null,
  metodoPagoId: b.metodoPagoId,
  observaciones: b.observaciones.trim(),
});

const NOMBRES_TRIBUTO: Record<string, string> = { '01': 'IVA', '05': 'ReteIVA', '06': 'ReteRenta' };
export const nombreTributo = (codigoDian: string): string => NOMBRES_TRIBUTO[codigoDian] ?? codigoDian;
