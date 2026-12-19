import { useEffect, useRef } from 'react';
import { agruparInvalidaciones } from '../application/gobernanza/agruparInvalidaciones';

function programar(tarea: () => void) {
  const timer = setTimeout(tarea, 300);
  return () => clearTimeout(timer);
}

export function useInvalidaciones<T extends { scopes: string[] }>(
  nombre: string,
  recibir: (aviso: T) => void | Promise<void>,
  scopes: string[] = [],
) {
  const callback = useRef(recibir);
  callback.current = recibir;
  const clave = scopes.join('|');
  useEffect(() => {
    const grupo = agruparInvalidaciones<T>(
      aviso => { void Promise.resolve(callback.current(aviso)).catch(() => undefined); },
      programar,
      clave ? clave.split('|') : [],
    );
    const listener = (evento: Event) => grupo.agregar((evento as CustomEvent<T>).detail);
    window.addEventListener(nombre, listener);
    return () => {
      window.removeEventListener(nombre, listener);
      grupo.cancelar();
    };
  }, [nombre, clave]);
}
