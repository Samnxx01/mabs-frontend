/**
 * Reglas puras del catálogo de botones gobernados: búsqueda, paginación, agrupación y selección.
 */

/** Campos de un botón que intervienen en la búsqueda y la agrupación. */
export interface BotonCatalogo {
  id: string;
  label: string;
  moduleId: string;
  moduleLabel: string;
  groupId: string;
  groupLabel: string;
  routePath: string;
}

/** Busca por id, botón, módulo, grupo o ruta (sin distinguir mayúsculas). */
export const filtrarBotones = <T extends BotonCatalogo>(catalog: readonly T[], search: string): T[] => {
  const term = search.trim().toLowerCase();
  if (!term) return [...catalog];
  return catalog.filter((item) => [item.id, item.label, item.moduleLabel, item.groupLabel, item.routePath]
    .some((value) => String(value || '').toLowerCase().includes(term)));
};

/** Agrupa por módulo y grupo conservando el orden de aparición. */
export const agruparBotones = <T extends BotonCatalogo>(items: T[]): Array<[string, T[]]> => {
  const map = new Map<string, T[]>();
  items.forEach((item) => {
    const key = `${item.moduleId}:${item.groupId}`;
    map.set(key, [...(map.get(key) ?? []), item]);
  });
  return [...map.entries()];
};

/** Nueva selección con los ids marcados o desmarcados. */
export const marcarBotones = <T extends string>(seleccion: ReadonlySet<T>, ids: T[], checked: boolean): Set<T> => {
  const next = new Set(seleccion);
  ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
  return next;
};
