import { useCallback, useMemo, useState } from 'react';

/** Lo que necesita la barra de activación en bloque. */
export interface Seleccion {
  /** Identificadores marcados que siguen en la lista. */
  ids: string[];
  total: number;
  activas: number;
  inactivas: number;
  estaMarcada: (id: string) => boolean;
  alternar: (id: string) => void;
  dejarMarcadas: (ids: string[]) => void;
  marcarTodas: (marcado: boolean) => void;
  marcarInactivas: () => void;
  marcarActivas: () => void;
}

/**
 * Selección múltiple sobre una lista que cambia en vivo: lo marcado sobrevive a las actualizaciones y solo cuenta lo que
 * sigue disponible. `disponibles` son las filas que se pueden marcar; `idDe` y `activaDe` deben ser funciones estables.
 */
export function useSeleccion<T>(disponibles: T[], idDe: (item: T) => string, activaDe: (item: T) => boolean): Seleccion {
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const ids = useMemo(() => disponibles.map(idDe).filter((id) => marcadas.has(id)), [disponibles, idDe, marcadas]);
  const activas = disponibles.filter(activaDe).length;

  const alternar = useCallback((id: string) => setMarcadas((previas) => {
    const siguientes = new Set(previas);
    if (!siguientes.delete(id)) siguientes.add(id);
    return siguientes;
  }), []);

  const dejarMarcadas = useCallback((nuevas: string[]) => setMarcadas(new Set(nuevas)), []);
  const marcar = (filtro: (item: T) => boolean): void => dejarMarcadas(disponibles.filter(filtro).map(idDe));

  return {
    ids,
    total: disponibles.length,
    activas,
    inactivas: disponibles.length - activas,
    estaMarcada: (id) => marcadas.has(id),
    alternar,
    dejarMarcadas,
    marcarTodas: (marcado) => marcar(() => marcado),
    marcarInactivas: () => marcar((item) => !activaDe(item)),
    marcarActivas: () => marcar(activaDe),
  };
}
