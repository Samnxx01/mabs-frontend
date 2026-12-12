// Búsqueda y selección del SKU de la pestaña de stock.
import { useDeferredValue, useMemo, useState } from 'react';
import type { BackendProducto } from '@/app/services/productosService';
import { coincidenciasSku, mejorCoincidenciaSku, opcionesSkuVisibles } from '@/app/services/inventario/filtroSkuStock';

/**
 * @param skuOptions Catálogo completo de SKU.
 * @param value SKU filtrado actualmente.
 * @param onChange Recibe el SKU elegido.
 * @param maximo Tope de opciones pintadas.
 */
export function useInventarioSkuStockSelect(
  skuOptions: BackendProducto[],
  value: string,
  onChange: (sku: string) => void,
  maximo: number,
) {
  const [query, setQuery] = useState('');
  const queryDiferida = useDeferredValue(query);

  const { opciones, totalCoincidencias } = useMemo(
    () => opcionesSkuVisibles(skuOptions, queryDiferida, value, maximo),
    [skuOptions, queryDiferida, value, maximo],
  );

  const nombreSeleccionado = useMemo(
    () => (value ? skuOptions.find((producto) => producto.sku === value)?.nombre || value : 'Todos los SKU'),
    [skuOptions, value],
  );

  const hayRecorte = totalCoincidencias > maximo;

  /** Si lo tecleado deja una sola coincidencia, se selecciona sola. */
  const handleQueryChange = (nextQuery: string): void => {
    setQuery(nextQuery);
    if (!nextQuery.trim()) return;
    const coincidencias = coincidenciasSku(skuOptions, nextQuery);
    if (coincidencias.length === 1 && coincidencias[0]?.sku) {
      onChange(coincidencias[0].sku);
    }
  };

  const commitQuery = (): void => {
    const seleccion = mejorCoincidenciaSku(skuOptions, query);
    if (seleccion?.sku) onChange(seleccion.sku);
  };

  return { query, opciones, totalCoincidencias, nombreSeleccionado, hayRecorte, handleQueryChange, commitQuery };
}
