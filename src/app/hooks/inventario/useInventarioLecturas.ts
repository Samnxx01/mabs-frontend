import { useCallback, useEffect, useRef } from 'react';

/** Cada recurso solo acepta su lectura mas reciente mientras la vista siga montada. */
export function useInventarioLecturas() {
  const activa = useRef(false);
  const turnos = useRef(new Map<string, symbol>());
  useEffect(() => {
    activa.current = true;
    return () => { activa.current = false; turnos.current.clear(); };
  }, []);
  return useCallback((recurso: string) => {
    const turno = Symbol(recurso);
    turnos.current.set(recurso, turno);
    return () => activa.current && turnos.current.get(recurso) === turno;
  }, []);
}
