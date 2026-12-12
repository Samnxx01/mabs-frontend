// Normalización y comparación de listas de ids de acciones de barra de herramientas.

/** Quita espacios y vacíos; devuelve undefined si no es una lista (significa "todas"). */
export const normalizarIdsAccion = <T extends string>(ids: readonly T[] | undefined): T[] | undefined => {
  if (!Array.isArray(ids)) return undefined;
  return ids.map((id) => String(id || '').trim() as T).filter(Boolean);
};

/** Compara dos listas de ids respetando el orden. */
export const mismosIdsAccion = <T extends string>(a: readonly T[] | undefined, b: readonly T[] | undefined): boolean => {
  const aa = normalizarIdsAccion(a) ?? [];
  const bb = normalizarIdsAccion(b) ?? [];
  if (aa.length !== bb.length) return false;
  return aa.every((id, index) => id === bb[index]);
};
