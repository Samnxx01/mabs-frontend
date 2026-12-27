import { useCallback, useRef, useState } from 'react';

/**
 * Ids con una escritura en curso. Permite varias a la vez, cada una bloqueada hasta que termina la suya,
 * para que actuar sobre una fila no reactive el botón de otra cuya petición sigue pendiente.
 */
export function useIdsEnCurso() {
  const activos = useRef(new Set<string>());
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  /** Marca el id. Devuelve false si ya estaba en curso: quien llama no debe repetir la petición. */
  const iniciar = useCallback((id: string): boolean => {
    if (activos.current.has(id)) return false;
    activos.current.add(id);
    setIds(new Set(activos.current));
    return true;
  }, []);

  const terminar = useCallback((id: string): void => {
    activos.current.delete(id);
    setIds(new Set(activos.current));
  }, []);

  return { ids, iniciar, terminar };
}
