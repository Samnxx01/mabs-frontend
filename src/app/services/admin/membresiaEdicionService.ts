/**
 * @module
 * Transformaciones puras del dominio de membresias.
 * Construye formularios, diferencias y payloads de renovacion; convierte unidades y resuelve opciones legacy.
 * No realiza HTTP ni modifica el estado de React.
 */
import type { MembresiaPrecioRow, VigenciaAtribucionRow } from '@/app/services/admin/parametrizacionMembresiaApi';
export type UnidadVigencia = 'HORAS' | 'DIAS';
/** La renovación toma su vigencia del catálogo, que además admite minutos. */
export type UnidadRenovacion = 'MINUTOS' | UnidadVigencia;
/** Cuánto amplía cada renovación sale del catálogo de vigencias; `tipoPagos` y la duración sueltos son de tarifas anteriores. */
export type RenovacionForm = { habilitada: boolean; precioMembresia: string; tipoPagos: string; duracionValor: string; duracionUnidad: UnidadRenovacion; reglaContableCodigo: string; generaComisiones: boolean; vigenciaEnlaceId: string; vigenciaMembresiaId: string };
/** Crea un formulario independiente de renovacion deshabilitada. */
export const renovacionVacia = (): RenovacionForm => ({ habilitada: false, precioMembresia: '', tipoPagos: '', duracionValor: '', duracionUnidad: 'HORAS', reglaContableCodigo: '', generaComisiones: false, vigenciaEnlaceId: '', vigenciaMembresiaId: '' });
/** Convierte el valor de vigencia a horas; la validacion del formulario corresponde al caso de uso. */
export const horasDeVigencia = (valor: string, unidad: UnidadRenovacion): number =>
  unidad === 'MINUTOS' ? Number(valor) / 60 : Number(valor) * (unidad === 'DIAS' ? 24 : 1);
/** Convierte horas guardadas a valor + unidad legible (24 h → 1 día). */
export const vigenciaDesdeHoras = (horas?: number | null): { duracionValor: string; duracionUnidad: UnidadRenovacion } => {
  const total = Number(horas);
  if (!Number.isFinite(total) || total <= 0) return { duracionValor: '', duracionUnidad: 'HORAS' };
  if (total % 24 === 0) return { duracionValor: String(total / 24), duracionUnidad: 'DIAS' };
  return Number.isInteger(total) ? { duracionValor: String(total), duracionUnidad: 'HORAS' }
    : { duracionValor: String(Math.round(total * 60)), duracionUnidad: 'MINUTOS' };
};
/** Prepara la renovacion para API; elimina campos de presentacion y transforma la duracion a horas. */
export const payloadRenovacion = (form: RenovacionForm) => {
  if (!form.habilitada) return { habilitada: false };
  const { duracionValor, duracionUnidad, tipoPagos, vigenciaMembresiaId, ...resto } = form;
  const duracion = vigenciaMembresiaId ? { vigenciaMembresiaId } : { tipoPagos: tipoPagos.trim(), duracionVigenciaHoras: horasDeVigencia(duracionValor, duracionUnidad) };
  return { ...resto, precioMembresia: Number(form.precioMembresia), ...duracion, reglaContableCodigo: form.reglaContableCodigo || null, vigenciaEnlaceId: form.vigenciaEnlaceId || null };
};
export type MembresiaEdicionForm = {
  renovacion: RenovacionForm;
  nombreMembresia: string; descripcion: string; beneficios: string[]; precioMembresia: string;
  /** Solo planes que aún no eligen una vigencia del catálogo. */
  tipoPagos: string; vigenciaMembresiaId: string; tipoProducto: string; monedasId: string; metodosPagoCodigos: string[];
  vigenciaAtribucionId: string; reglaContableCodigo: string;
};
/** Construye el formulario desde el detalle; convierte centavos a pesos y copia arrays editables. */
export const formularioMembresia = (row: MembresiaPrecioRow): MembresiaEdicionForm => ({
  renovacion: row.renovacion?.habilitada ? { habilitada: true, precioMembresia: String(Number(row.renovacion.precioMembresia) / 100), tipoPagos: row.renovacion.tipoPagos || row.renovacion.tipoPagoCodigo || '', ...vigenciaDesdeHoras(row.renovacion.duracionVigenciaHoras), reglaContableCodigo: row.renovacion.reglaContableCodigo || '', generaComisiones: row.renovacion.generaComisiones === true, vigenciaEnlaceId: row.renovacion.vigenciaEnlaceId || '', vigenciaMembresiaId: row.renovacion.vigenciaMembresiaId || '' } : renovacionVacia(),
  nombreMembresia: row.nombreMembresia, descripcion: row.descripcion, beneficios: [...row.beneficios],
  precioMembresia: String(Number(row.precioMembresia) / 100), tipoPagos: row.vigenciaMembresiaId ? '' : row.tipoPagos, vigenciaMembresiaId: row.vigenciaMembresiaId,
  tipoProducto: row.tipoProducto, monedasId: row.monedaId || '', metodosPagoCodigos: [...row.metodosPagoCodigos],
  vigenciaAtribucionId: row.vigenciaAtribucionId, reglaContableCodigo: row.reglaContableCodigo,
});
const payload = (form: MembresiaEdicionForm): Record<string, unknown> => ({
  renovacion: payloadRenovacion(form.renovacion),
  nombreMembresia: form.nombreMembresia.trim(), descripcion: form.descripcion.trim(),
  beneficios: form.beneficios.map(texto => texto.trim()).filter(Boolean), precioMembresia: Number(form.precioMembresia),
  tipoPagos: form.tipoPagos || null, vigenciaMembresiaId: form.vigenciaMembresiaId || null, tipoProducto: form.tipoProducto || null, monedasId: form.monedasId || null,
  metodosPagoCodigos: form.metodosPagoCodigos, vigenciaAtribucionId: form.vigenciaAtribucionId || null,
  reglaContableCodigo: form.reglaContableCodigo || null,
});
/** Compara payloads normalizados y devuelve solo los campos modificados. */
export const cambiosMembresia = (actual: MembresiaEdicionForm, original: MembresiaEdicionForm): Record<string, unknown> => {
  const anterior = payload(original);
  return Object.fromEntries(Object.entries(payload(actual)).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(anterior[key])));
};
export type OpcionEdicion = { value: string; label: string; aliases?: string[]; disabled?: boolean };
/** Reconoce aliases y conserva valores guardados que ya no aparecen en el catalogo. */
export const opcionesConValorGuardado = (options: OpcionEdicion[], value: string, label?: string): { value: string; options: OpcionEdicion[] } => {
  const selected = options.find(option => option.value === value || option.aliases?.includes(value));
  if (!value || selected) return { value: selected?.value || value, options };
  return { value, options: [...options, { value, label: (label || value) + ' (guardado)' }] };
};

export interface MetodoPagoOption {
    codigo: string;
    nombre: string;
    descripcion?: string;
}
export interface TipoPagoOption {
    codigo: string;
    nombre: string;
    descripcion?: string;
    estado?: boolean;
    /** Vigencia parametrizable en horas (ej: Diario=24, Quincenal=360, Mensual=720, Anual=8760). */
    duracionHoras?: number | null;
}

/** Adapta nombres legacy y objetos de API; descarta entradas sin nombre. */
export const normalizarTipoPago = (raw: unknown): TipoPagoOption | null => {
    if (typeof raw === 'string') {
        const nombre = raw.trim();
        return nombre ? { codigo: nombre, nombre, estado: true, duracionHoras: null } : null;
    }
    if (!raw || typeof raw !== 'object') return null;
    const row = raw as Record<string, unknown>;
    const nombre = String(row.nombre ?? row.tipo ?? row.tipoPagos ?? '').trim();
    if (!nombre) return null;
    const duracionRaw = row.duracionHoras;
    const duracionHoras = duracionRaw === null || duracionRaw === undefined || duracionRaw === ''
        ? null
        : Number(duracionRaw);
    return {
        codigo: String(row.codigo ?? row.id ?? row.iud ?? nombre).trim(),
        nombre,
        descripcion: String(row.descripcion ?? '').trim(),
        estado: row.estado !== false && row.activo !== false,
        duracionHoras: Number.isFinite(duracionHoras) ? duracionHoras : null,
    };
};

/** Convierte el precio persistido en centavos a pesos para su presentacion. */
export const normalizarPrecioDesdeCentavos = (valor: number | string | null | undefined) =>
    Number(valor || 0) / 100;



/** Convierte la entrada del campo a horas; devuelve null para valores vacios o no finitos. */
export function duracionPagoEnHoras(valor: string, unidad: UnidadRenovacion): number | null {
    const numero = valor === '' ? null : Number(valor);
    return numero === null || !Number.isFinite(numero) ? null : horasDeVigencia(valor, unidad);
}

/** Proyecta las horas guardadas a la unidad visible sin modificar el dato persistido. */
export function valorDuracionPago(horas: number | null | undefined, unidad: UnidadRenovacion): string {
    if (!horas) return '';
    // Los minutos se guardan como fracción de hora: se redondea para no mostrar decimales.
    return String(unidad === 'MINUTOS' ? Math.round(horas * 60) : unidad === 'DIAS' ? horas / 24 : horas);
}

/** Elige dias para multiplos de 24 mayores a un dia; en otro caso usa horas. */
export function unidadDuracionPago(horas: number): UnidadRenovacion {
    if (!Number.isInteger(horas)) return 'MINUTOS';
    return horas % 24 === 0 && horas > 24 ? 'DIAS' : 'HORAS';
}

/** Actualiza una posicion en una copia de los cuatro beneficios editables. */
export function actualizarBeneficioMembresia(beneficios: string[], index: number, texto: string) {
    const valores = Array.from({ length: 4 }, (_, posicion) => beneficios[posicion] || '');
    valores[index] = texto;
    return valores;
}

/** Prepara opciones de productos con respaldo para codigos legacy. */
export function opcionesTipoProducto(options: { nombre: string; codigo: string }[], value: string) {
    return opcionesConValorGuardado(options.map(tipo => ({ value: tipo.nombre, label: tipo.nombre, aliases: [tipo.codigo] })), value);
}

/** Resuelve opciones visibles, etiqueta y seleccion; incluye metodos guardados ausentes del catalogo. */
export function seleccionMetodosPago(options: MetodoPagoOption[], value: string[]) {
    const opcionesVisibles = [...options, ...value.filter(codigo => !options.some(metodo => metodo.codigo === codigo)).map(codigo => ({ codigo, nombre: codigo + ' (guardado)' }))];
    const etiqueta = value.length === 0 ? 'Sin método de pago'
        : value.length === 1 ? opcionesVisibles.find(metodo => metodo.codigo === value[0])?.nombre || value[0]
            : `${value.length} métodos seleccionados`;
    return { opcionesVisibles, etiqueta, seleccionados: new Set(value) };
}

/** Agrega o quita un codigo sin mutar la lista recibida. */
export function alternarMetodoPago(value: string[], codigo: string) {
    return value.includes(codigo) ? value.filter(actual => actual !== codigo) : [...value, codigo];
}

const minutosDeVigencia = (valor: string, unidad: UnidadRenovacion) => Math.round(horasDeVigencia(valor, unidad) * 60) || 0;
/** Texto legible de una duración guardada en horas. */
export const textoDuracion = (horas?: number | null): string => {
  const { duracionValor, duracionUnidad } = vigenciaDesdeHoras(horas);
  if (!duracionValor) return 'Sin vigencia definida';
  const nombres = { MINUTOS: ['minuto', 'minutos'], HORAS: ['hora', 'horas'], DIAS: ['día', 'días'] }[duracionUnidad];
  return `${duracionValor} ${nombres[duracionValor === '1' ? 0 : 1]}`;
};
export type OpcionVigencia = { value: string; label: string; duracionValor: string; duracionUnidad: UnidadRenovacion };
/** Vigencias con tiempo del catálogo; conserva la guardada en la tarifa aunque ya no esté en él. */
export function opcionesVigenciaRenovacion(vigencias: VigenciaAtribucionRow[], form: RenovacionForm): { value: string; options: OpcionVigencia[] } {
  const options: OpcionVigencia[] = vigenciasElegibles(vigencias, form.vigenciaMembresiaId).flatMap(v => v.tipo === 'CON_LIMITE' && v.valor && v.unidad
    ? [{ value: String(v.id), label: `${v.nombre} · ${v.valor} ${v.unidad.toLowerCase()}`, duracionValor: String(v.valor), duracionUnidad: v.unidad }] : []);
  const minutos = minutosDeVigencia(form.duracionValor, form.duracionUnidad);
  // Una tarifa con tipo de pago anterior se muestra como guardada: solo queda ligada al catálogo cuando se elige una vigencia.
  const anterior = !form.vigenciaMembresiaId && form.tipoPagos;
  const elegida = options.find(o => (form.vigenciaMembresiaId ? o.value === form.vigenciaMembresiaId
    : !anterior && minutosDeVigencia(o.duracionValor, o.duracionUnidad) === minutos));
  if (!minutos || elegida) return { value: elegida?.value || '', options };
  const actual: OpcionVigencia = { value: 'fuera-del-catalogo', duracionValor: form.duracionValor, duracionUnidad: form.duracionUnidad,
    label: `${anterior ? `${form.tipoPagos} · ` : ''}${textoDuracion(horasDeVigencia(form.duracionValor, form.duracionUnidad))} (${anterior ? 'guardado' : 'fuera del catálogo'})` };
  return { value: actual.value, options: [...options, actual] };
}

/** Texto de una vigencia del catálogo: «Mensual · 30 dias». */
export const etiquetaVigencia = (v: VigenciaAtribucionRow) =>
  `${v.nombre} · ${v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}`;
/** Opción que representa el tipo de pago guardado antes de usar el catálogo de vigencias. */
export const TIPO_PAGO_ANTERIOR = 'tipo-anterior';
/** Vigencias activas; una desactivada solo se conserva si es la guardada (el backend rechaza elegirla de nuevo). */
const vigenciasElegibles = (vigencias: VigenciaAtribucionRow[], guardada: string) =>
  vigencias.filter(v => v.estado !== false || String(v.id) === guardada);
/** Vigencias que se ofrecen como tipo de pago del plan; conserva lo guardado aunque no esté en el catálogo. */
export function opcionesTipoPagoPlan(vigencias: VigenciaAtribucionRow[], form: Pick<MembresiaEdicionForm, 'tipoPagos' | 'vigenciaMembresiaId'>): { value: string; options: OpcionEdicion[] } {
  const options = [
    ...(form.tipoPagos ? [{ value: TIPO_PAGO_ANTERIOR, label: `${form.tipoPagos} (guardado)` }] : []),
    ...vigenciasElegibles(vigencias, form.vigenciaMembresiaId).map(v => ({ value: String(v.id), label: etiquetaVigencia(v) })),
  ];
  if (!form.vigenciaMembresiaId) return { value: form.tipoPagos ? TIPO_PAGO_ANTERIOR : '', options };
  return opcionesConValorGuardado(options, form.vigenciaMembresiaId, 'Vigencia');
}
