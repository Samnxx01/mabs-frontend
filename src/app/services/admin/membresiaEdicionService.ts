/**
 * @module
 * Transformaciones puras del dominio de membresias.
 * Construye formularios, diferencias y payloads de renovacion; convierte unidades y resuelve opciones legacy.
 * No realiza HTTP ni modifica el estado de React.
 */
import type { MembresiaPrecioRow } from '@/app/services/admin/parametrizacionMembresiaApi';
export type UnidadVigencia = 'HORAS' | 'DIAS';
/** Tipo de pago y vigencia son datos separados: la vigencia (cuánto amplía cada renovación) se elige aparte del tipo de pago. */
export type RenovacionForm = { habilitada: boolean; precioMembresia: string; tipoPagos: string; duracionValor: string; duracionUnidad: UnidadVigencia; reglaContableCodigo: string; generaComisiones: boolean };
/** Crea un formulario independiente de renovacion deshabilitada. */
export const renovacionVacia = (): RenovacionForm => ({ habilitada: false, precioMembresia: '', tipoPagos: '', duracionValor: '', duracionUnidad: 'HORAS', reglaContableCodigo: '', generaComisiones: false });
/** Convierte el valor de vigencia a horas; la validacion del formulario corresponde al caso de uso. */
export const horasDeVigencia = (valor: string, unidad: UnidadVigencia): number => Number(valor) * (unidad === 'DIAS' ? 24 : 1);
/** Convierte horas guardadas a valor + unidad legible (24 h → 1 día). */
export const vigenciaDesdeHoras = (horas?: number | null): { duracionValor: string; duracionUnidad: UnidadVigencia } => {
  const total = Number(horas);
  if (!Number.isFinite(total) || total <= 0) return { duracionValor: '', duracionUnidad: 'HORAS' };
  return total % 24 === 0 ? { duracionValor: String(total / 24), duracionUnidad: 'DIAS' } : { duracionValor: String(total), duracionUnidad: 'HORAS' };
};
/** Prepara la renovacion para API; elimina campos de presentacion y transforma la duracion a horas. */
export const payloadRenovacion = (form: RenovacionForm) => {
  if (!form.habilitada) return { habilitada: false };
  const { duracionValor, duracionUnidad, ...resto } = form;
  return { ...resto, precioMembresia: Number(form.precioMembresia), tipoPagos: form.tipoPagos.trim(), duracionVigenciaHoras: horasDeVigencia(duracionValor, duracionUnidad), reglaContableCodigo: form.reglaContableCodigo || null };
};
export type MembresiaEdicionForm = {
  renovacion: RenovacionForm;
  nombreMembresia: string; descripcion: string; beneficios: string[]; precioMembresia: string;
  tipoPagos: string; tipoProducto: string; monedasId: string; metodosPagoCodigos: string[];
  vigenciaAtribucionId: string; reglaContableCodigo: string;
};
/** Construye el formulario desde el detalle; convierte centavos a pesos y copia arrays editables. */
export const formularioMembresia = (row: MembresiaPrecioRow): MembresiaEdicionForm => ({
  renovacion: row.renovacion?.habilitada ? { habilitada: true, precioMembresia: String(Number(row.renovacion.precioMembresia) / 100), tipoPagos: row.renovacion.tipoPagos || row.renovacion.tipoPagoCodigo || '', ...vigenciaDesdeHoras(row.renovacion.duracionVigenciaHoras), reglaContableCodigo: row.renovacion.reglaContableCodigo || '', generaComisiones: row.renovacion.generaComisiones === true } : renovacionVacia(),
  nombreMembresia: row.nombreMembresia, descripcion: row.descripcion, beneficios: [...row.beneficios],
  precioMembresia: String(Number(row.precioMembresia) / 100), tipoPagos: row.tipoPagos,
  tipoProducto: row.tipoProducto, monedasId: row.monedaId || '', metodosPagoCodigos: [...row.metodosPagoCodigos],
  vigenciaAtribucionId: row.vigenciaAtribucionId, reglaContableCodigo: row.reglaContableCodigo,
});
const payload = (form: MembresiaEdicionForm): Record<string, unknown> => ({
  renovacion: payloadRenovacion(form.renovacion),
  nombreMembresia: form.nombreMembresia.trim(), descripcion: form.descripcion.trim(),
  beneficios: form.beneficios.map(texto => texto.trim()).filter(Boolean), precioMembresia: Number(form.precioMembresia),
  tipoPagos: form.tipoPagos || null, tipoProducto: form.tipoProducto || null, monedasId: form.monedasId || null,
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



/** Sugiere una vigencia solo mientras el usuario no haya definido una propia. */
export function seleccionarTipoPagoRenovacion(value: RenovacionForm, tipoPagos: string, tipos: { codigo: string; duracionHoras?: number | null }[]): RenovacionForm {
    const duracion = tipos.find(tipo => tipo.codigo === tipoPagos)?.duracionHoras;
    return { ...value, tipoPagos, ...(!value.duracionValor ? vigenciaDesdeHoras(duracion) : {}) };
}

/** Convierte la entrada del campo a horas; devuelve null para valores vacios o no finitos. */
export function duracionPagoEnHoras(valor: string, unidad: UnidadVigencia): number | null {
    const numero = valor === '' ? null : Number(valor);
    return numero === null || !Number.isFinite(numero) ? null : numero * (unidad === 'DIAS' ? 24 : 1);
}

/** Proyecta las horas guardadas a la unidad visible sin modificar el dato persistido. */
export function valorDuracionPago(horas: number | null | undefined, unidad: UnidadVigencia): string {
    return horas ? String(unidad === 'DIAS' ? horas / 24 : horas) : '';
}

/** Elige dias para multiplos de 24 mayores a un dia; en otro caso usa horas. */
export function unidadDuracionPago(horas: number): UnidadVigencia {
    return horas % 24 === 0 && horas > 24 ? 'DIAS' : 'HORAS';
}

/** Actualiza una posicion en una copia de los cuatro beneficios editables. */
export function actualizarBeneficioMembresia(beneficios: string[], index: number, texto: string) {
    const valores = Array.from({ length: 4 }, (_, posicion) => beneficios[posicion] || '');
    valores[index] = texto;
    return valores;
}

/** Prepara opciones de tipos de pago con aliases y respaldo para valores guardados. */
export function opcionesTipoPago(options: { codigo: string; nombre: string }[], value: string) {
    return opcionesConValorGuardado(options.map(tipo => ({ value: tipo.codigo, label: tipo.nombre, aliases: [tipo.nombre] })), value);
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
