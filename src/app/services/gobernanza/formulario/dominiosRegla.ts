/**
 * Selección múltiple de dominios de una regla. El formulario la guarda como texto (ids separados por coma).
 * Funciones puras: sin React, HTTP ni estado.
 */
export type DominioSeleccionable = {
  id: string;
  etiqueta: string;
  dominio: string;
  activo: boolean;
  /** Es el dominio del propio tenant (o de su rama): la selección debe conservarlo. */
  delTenant: boolean;
};

export type FilaSelectorDominio = { id: string; texto: string; marcado: boolean; delTenant: boolean };

/** Ids elegidos a partir del valor del campo. */
export function separarIdsDominios(valor: unknown): string[] {
  return [...new Set(String(valor ?? '').split(',').map((id) => id.trim()).filter(Boolean))];
}

/** Valor del campo a partir de los dominios guardados en una regla (vacío si no tiene relación). */
export function valorDominiosDeRegla(regla: unknown): string {
  const relacionados = (regla as { apisDominios?: unknown } | undefined)?.apisDominios;
  if (!Array.isArray(relacionados)) return '';
  return relacionados
    .map((item) => String((item as { _id?: string })?._id ?? (item as { iud?: string })?.iud ?? item ?? '').trim())
    .filter(Boolean)
    .join(',');
}

/** Nuevo valor del campo al marcar o desmarcar un dominio. */
export function alternarIdDominio(valor: unknown, id: string, marcado: boolean): string {
  const resto = separarIdsDominios(valor).filter((actual) => actual !== id);
  return (marcado ? [...resto, id] : resto).join(',');
}

/** Filas a pintar: las seleccionables y las ya relacionadas que no vienen en la lista. */
export function filasSelectorDominios(dominios: DominioSeleccionable[], valor: unknown, textoConservado = 'Dominio ya relacionado con la regla'): FilaSelectorDominio[] {
  const elegidos = new Set(separarIdsDominios(valor));
  const listados = new Set(dominios.map((d) => d.id));
  const disponibles = dominios.map((d) => ({
    id: d.id,
    texto: `${d.etiqueta || 'Sin etiqueta'} · ${d.dominio}${d.activo ? '' : ' (inactivo)'}`,
    marcado: elegidos.has(d.id),
    delTenant: d.delTenant,
  }));
  const conservados = [...elegidos]
    .filter((id) => !listados.has(id))
    .map((id) => ({ id, texto: textoConservado, marcado: true, delTenant: false }));
  return [...disponibles, ...conservados];
}
