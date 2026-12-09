import { useCallback, useMemo } from 'react';
import { cambiarEstadoEnBloque } from '../api/clavesSistema.api';
import type { ClaveSistema, ResultadoEnBloque } from '../types/clavesSistema.types';
import { useSeleccion } from './useSeleccion';

// La conexión a la base se activa una por una, nunca en bloque.
const FUERA_DE_BLOQUE = ['MONGODB_URI', 'DBNAME'];

const esSeleccionable = (clave: ClaveSistema): boolean => clave.parametrizada && !FUERA_DE_BLOQUE.includes(clave.nombre);
const nombreDe = (clave: ClaveSistema): string => clave.nombre;
const estaActiva = (clave: ClaveSistema): boolean => clave.estado;

/** Selección de variables ya parametrizadas (las sincronizadas o guardadas) para activarlas o desactivarlas en bloque. */
export function useSeleccionClaves(
  claves: ClaveSistema[],
  setOcupada: (nombre: string | null) => void,
  refrescar: () => Promise<void>,
) {
  const disponibles = useMemo(() => claves.filter(esSeleccionable), [claves]);
  const seleccion = useSeleccion(disponibles, nombreDe, estaActiva);
  const { ids, dejarMarcadas } = seleccion;

  /** Activa o desactiva lo marcado; deja marcadas solo las que fallaron. */
  const aplicar = useCallback(async (estado: boolean): Promise<ResultadoEnBloque> => {
    setOcupada('*');
    try {
      const resultado = await cambiarEstadoEnBloque(ids, estado);
      dejarMarcadas(resultado.fallidas.map((fallida) => fallida.nombre));
      await refrescar();
      return resultado;
    } finally {
      setOcupada(null);
    }
  }, [ids, dejarMarcadas, setOcupada, refrescar]);

  return { ...seleccion, esSeleccionable, aplicar };
}
