import type { MembresiaPrecioRow } from './parametrizacionMembresiaApi';
export type RenovacionForm = { habilitada: boolean; precioMembresia: string; tipoPagos: string; reglaContableCodigo: string; generaComisiones: boolean };
export const renovacionVacia = (): RenovacionForm => ({ habilitada: false, precioMembresia: '', tipoPagos: '', reglaContableCodigo: '', generaComisiones: false });
export const payloadRenovacion = (form: RenovacionForm) => form.habilitada ? { ...form, precioMembresia: Number(form.precioMembresia), tipoPagos: form.tipoPagos.trim(), reglaContableCodigo: form.reglaContableCodigo || null } : { habilitada: false };
export type MembresiaEdicionForm = {
  renovacion: RenovacionForm;
  nombreMembresia: string; descripcion: string; beneficios: string[]; precioMembresia: string;
  tipoPagos: string; tipoProducto: string; monedasId: string; metodosPagoCodigos: string[];
  vigenciaAtribucionId: string; reglaContableCodigo: string;
};
export const formularioMembresia = (row: MembresiaPrecioRow): MembresiaEdicionForm => ({
  renovacion: row.renovacion?.habilitada ? { habilitada: true, precioMembresia: String(Number(row.renovacion.precioMembresia) / 100), tipoPagos: row.renovacion.tipoPagos || row.renovacion.tipoPagoCodigo || '', reglaContableCodigo: row.renovacion.reglaContableCodigo || '', generaComisiones: row.renovacion.generaComisiones === true } : renovacionVacia(),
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
export type OpcionEdicion = { value: string; label: string; aliases?: string[] };
export const opcionesConValorGuardado = (options: OpcionEdicion[], value: string, label?: string): { value: string; options: OpcionEdicion[] } => {
  const selected = options.find(option => option.value === value || option.aliases?.includes(value));
  if (!value || selected) return { value: selected?.value || value, options };
  return { value, options: [...options, { value, label: (label || value) + ' (guardado)' }] };
};
