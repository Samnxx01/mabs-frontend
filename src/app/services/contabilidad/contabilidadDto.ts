/** Adapta el protocolo público existente (`iud`) al identificador canónico de los modelos de aplicación. */
export function normalizarDtoContable<T>(valor: T): T {
  if (Array.isArray(valor)) return valor.map((v) => normalizarDtoContable(v)) as T;
  if (!valor || typeof valor !== 'object') return valor;
  const copia: Record<string, unknown> = Object.fromEntries(Object.entries(valor).map(([key, v]) => [key, normalizarDtoContable(v)]));
  if (typeof copia.iud === 'string' && !copia._id) copia._id = copia.iud;
  return copia as T;
}
