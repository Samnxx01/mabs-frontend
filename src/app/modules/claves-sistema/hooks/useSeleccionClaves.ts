import { useCallback, useMemo, useState } from 'react';
import { cambiarEstadoEnBloque } from '../api/clavesSistema.api';
import type { ClaveSistema, ResultadoEnBloque } from '../types/clavesSistema.types';

// La conexión a la base se activa una por una, nunca en bloque.
const FUERA_DE_BLOQUE = ['MONGODB_URI', 'DBNAME'];

const esSeleccionable = (clave: ClaveSistema): boolean => clave.parametrizada && !FUERA_DE_BLOQUE.includes(clave.nombre);

/** Selección de variables ya parametrizadas (las sincronizadas o guardadas) para activarlas o desactivarlas en bloque. */
export function useSeleccionClaves(
  claves: ClaveSistema[],
  setOcupada: (nombre: string | null) => void,
  recargar: () => Promise<void>,
) {
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const disponibles = useMemo(() => claves.filter(esSeleccionable), [claves]);
  // Solo cuenta lo que sigue en la lista (otra sesión pudo quitar una variable).
  const nombres = useMemo(
    () => disponibles.filter((clave) => marcadas.has(clave.nombre)).map((clave) => clave.nombre),
    [disponibles, marcadas],
  );

  const alternar = useCallback((nombre: string) => setMarcadas((previas) => {
    const siguientes = new Set(previas);
    if (!siguientes.delete(nombre)) siguientes.add(nombre);
    return siguientes;
  }), []);

  const marcar = useCallback((filtro: (clave: ClaveSistema) => boolean) => {
    setMarcadas(new Set(disponibles.filter(filtro).map((clave) => clave.nombre)));
  }, [disponibles]);

  /** Activa o desactiva lo marcado; deja marcadas solo las que fallaron. */
  const aplicar = useCallback(async (estado: boolean): Promise<ResultadoEnBloque> => {
    setOcupada('*');
    try {
      const resultado = await cambiarEstadoEnBloque(nombres, estado);
      setMarcadas(new Set(resultado.fallidas.map((fallida) => fallida.nombre)));
      await recargar();
      return resultado;
    } finally {
      setOcupada(null);
    }
  }, [nombres, setOcupada, recargar]);

  return {
    nombres,
    total: disponibles.length,
    inactivas: disponibles.filter((clave) => !clave.estado).length,
    activas: disponibles.filter((clave) => clave.estado).length,
    esSeleccionable,
    estaMarcada: (nombre: string): boolean => marcadas.has(nombre),
    alternar,
    marcarTodas: (marcado: boolean) => marcar(() => marcado),
    marcarInactivas: () => marcar((clave) => !clave.estado),
    marcarActivas: () => marcar((clave) => clave.estado),
    aplicar,
  };
}
