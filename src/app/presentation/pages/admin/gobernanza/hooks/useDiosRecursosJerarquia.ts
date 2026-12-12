import { useEffect, useMemo, useState } from 'react';
import {
  aplicarMarcaRecursos,
  filtrarArbolRecursos,
  filtrarRecursosPlanos,
} from '@/app/services/gobernanza/filtroRecursosJerarquia';
import type { DiosRecursoRow, DiosRecursoSuiteJerarquia } from '../diosReglaRecursosJerarquia';
import { gobernanzaEntityId } from '../gobernanzaEntityId';

interface Opciones {
  tree: DiosRecursoSuiteJerarquia[];
  flatFallback: DiosRecursoRow[];
  seleccionados: string[];
  onChangeSeleccion: (ids: string[]) => void;
  onToggleIds?: (ids: string[], on: boolean) => void;
  search: string;
}

/**
 * Búsqueda, módulos abiertos y marcado de recursos del árbol de una regla DIOS.
 * @returns Árbol filtrado, selección y acciones.
 */
export function useDiosRecursosJerarquia({ tree, flatFallback, seleccionados, onChangeSeleccion, onToggleIds, search }: Opciones) {
  const [modulosAbiertos, setModulosAbiertos] = useState<Set<string>>(() => new Set());

  const searchTerm = search.trim().toLocaleLowerCase('es');
  const filteredTree = useMemo(() => filtrarArbolRecursos(tree, searchTerm, gobernanzaEntityId), [tree, searchTerm]);
  const filteredFlatFallback = useMemo(
    () => filtrarRecursosPlanos(flatFallback, searchTerm, gobernanzaEntityId),
    [flatFallback, searchTerm],
  );

  useEffect(() => {
    if (!filteredTree.length) return;
    const keys = filteredTree.flatMap((suite) =>
      suite.modulos.map((mod) => `${gobernanzaEntityId(suite)}::${gobernanzaEntityId(mod)}`)
    );
    setModulosAbiertos(new Set(keys));
  }, [filteredTree]);

  const recursosFlat = useMemo(
    () => (tree.length ? filteredTree.flatMap((s) => s.modulos.flatMap((m) => m.formularios)) : filteredFlatFallback),
    [tree.length, filteredTree, filteredFlatFallback],
  );

  const selSet = useMemo(() => new Set(seleccionados.map((id) => String(id).trim())), [seleccionados]);

  /** Marca o desmarca varios recursos (módulo completo o uno solo). */
  const marcarIds = (ids: string[], on: boolean): void => {
    if (onToggleIds) { onToggleIds(ids, on); return; }
    onChangeSeleccion(aplicarMarcaRecursos(selSet, ids, on));
  };

  const toggleModuloExpanded = (moduloKey: string) => {
    setModulosAbiertos((prev) => {
      const next = new Set(prev);
      if (next.has(moduloKey)) next.delete(moduloKey);
      else next.add(moduloKey);
      return next;
    });
  };

  return {
    modulosAbiertos, filteredTree, filteredFlatFallback, recursosFlat, selSet,
    toggle: (id: string, on: boolean): void => marcarIds([id], on),
    marcarIds,
    toggleModuloExpanded,
  };
}
