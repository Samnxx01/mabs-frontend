import { useMemo, useState } from 'react';
import { agruparBotones, filtrarBotones, marcarBotones } from '@/app/services/gobernanza/catalogoBotonesFiltro';
import type { GovernedActionDefinition } from './registry/governedActionCatalog';

interface Opciones {
  selectedIds: ReadonlySet<string>;
  onSelectedIdsChange: (ids: Set<string>) => void;
  catalog: readonly GovernedActionDefinition[];
}

/**
 * Búsqueda, paginación local y selección (por botón o por grupo) del catálogo de botones gobernados.
 * @returns Botones filtrados, grupos de la página y acciones.
 */
export function useGovernedButtonCatalogEditor({ selectedIds, onSelectedIdsChange, catalog }: Opciones) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filtered = useMemo(() => filtrarBotones(catalog, search), [catalog, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  // La página no puede superar el total (ajuste durante el render, sin efecto).
  if (page > totalPages) setPage(totalPages);
  const paginated = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page, pageSize],
  );
  const groups = useMemo(() => agruparBotones(paginated), [paginated]);

  /** Cambiar la búsqueda o el tamaño vuelve a la primera página. */
  const buscar = (valor: string): void => { setSearch(valor); setPage(1); };
  const cambiarTamano = (valor: number): void => { setPageSize(valor); setPage(1); };

  return {
    search, buscar, page, setPage, pageSize, cambiarTamano, filtered, totalPages, groups,
    toggle: (id: string, checked: boolean): void => onSelectedIdsChange(marcarBotones(selectedIds, [id], checked)),
    toggleGrupo: (items: GovernedActionDefinition[], checked: boolean): void =>
      onSelectedIdsChange(marcarBotones<string>(selectedIds, items.map((item) => item.id), checked)),
  };
}
