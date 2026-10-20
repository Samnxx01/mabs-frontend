import type { MembresiaPrecioRow } from './parametrizacionMembresiaApi';
export type UnidadVigencia = 'HORAS' | 'DIAS';
/** Tipo de pago y vigencia son datos separados: la vigencia (cuánto amplía cada renovación) se elige aparte del tipo de pago. */
export type RenovacionForm = { habilitada: boolean; precioMembresia: string; tipoPagos: string; duracionValor: string; duracionUnidad: UnidadVigencia; reglaContableCodigo: string; generaComisiones: boolean };
export const renovacionVacia = (): RenovacionForm => ({ habilitada: false, precioMembresia: '', tipoPagos: '', duracionValor: '', duracionUnidad: 'HORAS', reglaContableCodigo: '', generaComisiones: false });
export const horasDeVigencia = (valor: string, unidad: UnidadVigencia): number => Number(valor) * (unidad === 'DIAS' ? 24 : 1);
/** Convierte horas guardadas a valor + unidad legible (24 h → 1 día). */
export const vigenciaDesdeHoras = (horas?: number | null): { duracionValor: string; duracionUnidad: UnidadVigencia } => {
  const total = Number(horas);
  if (!Number.isFinite(total) || total <= 0) return { duracionValor: '', duracionUnidad: 'HORAS' };
  return total % 24 === 0 ? { duracionValor: String(total / 24), duracionUnidad: 'DIAS' } : { duracionValor: String(total), duracionUnidad: 'HORAS' };
};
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
export const cambiosMembresia = (actual: MembresiaEdicionForm, original: MembresiaEdicionForm): Record<string, unknown> => {
  const anterior = payload(original);
  return Object.fromEntries(Object.entries(payload(actual)).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(anterior[key])));
};
export type OpcionEdicion = { value: string; label: string; aliases?: string[]; disabled?: boolean };
export const opcionesConValorGuardado = (options: OpcionEdicion[], value: string, label?: string): { value: string; options: OpcionEdicion[] } => {
  const selected = options.find(option => option.value === value || option.aliases?.includes(value));
  if (!value || selected) return { value: selected?.value || value, options };
  return { value, options: [...options, { value, label: (label || value) + ' (guardado)' }] };
};
