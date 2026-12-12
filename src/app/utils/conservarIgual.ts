/**
 * Utilidades para recargas silenciosas: si el servidor devuelve lo mismo que ya se tiene, se conserva la
 * referencia anterior para que React no repinte ni se disparen efectos que reinician lo que el usuario hace.
 */

/**
 * @param previo Valor que se está mostrando.
 * @param siguiente Valor recién consultado.
 * @returns `previo` si ambos son equivalentes; si no, `siguiente`.
 */
export const conservarIgual = <T>(previo: T, siguiente: T): T =>
  (JSON.stringify(previo) === JSON.stringify(siguiente) ? previo : siguiente);

/**
 * Igual que `conservarIgual`, pero elemento por elemento: los que no cambiaron mantienen su referencia.
 * @param previo Lista que se está mostrando.
 * @param siguiente Lista recién consultada.
 * @returns La lista anterior si nada cambió; si no, la nueva reutilizando los elementos sin cambios.
 */
export const conservarElementos = <T>(previo: T[], siguiente: T[]): T[] => {
  const anteriores = new Map(previo.map((item) => [JSON.stringify(item), item]));
  const lista = siguiente.map((item) => anteriores.get(JSON.stringify(item)) ?? item);
  return lista.length === previo.length && lista.every((item, i) => item === previo[i]) ? previo : lista;
};
