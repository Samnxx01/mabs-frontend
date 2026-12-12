import { useState } from 'react';

/** Opciones de `useAjustarAlCambiar`. */
interface OpcionesAjuste {
  /** Si es true, el ajuste también se aplica en el primer render (equivale a un efecto que corre al montar). */
  incluirMontaje?: boolean;
}

/**
 * Ajusta estado local cuando cambia algún valor de entrada (prop, dato cargado, etc.), sin usar un efecto.
 * Es el patrón recomendado por React («ajustar estado al cambiar una prop»): la comparación con los valores
 * previos y los `setState` ocurren durante el render, así que el componente no pinta un cuadro intermedio con
 * el estado viejo ni dispara una cascada de renders desde un efecto.
 *
 * @param dependencias Valores de entrada; el ajuste corre cuando alguno cambia (comparación `Object.is`).
 * @param ajustar Función que aplica los `setState` necesarios; solo debe escribir estado de este componente.
 * @param opciones `incluirMontaje` para aplicar el ajuste también en el primer render.
 */
export function useAjustarAlCambiar(
  dependencias: readonly unknown[],
  ajustar: () => void,
  { incluirMontaje = false }: OpcionesAjuste = {},
): void {
  const [previas, setPrevias] = useState<readonly unknown[] | null>(incluirMontaje ? null : dependencias);
  const cambio = previas === null
    || previas.length !== dependencias.length
    || dependencias.some((valor, i) => !Object.is(valor, previas[i]));
  if (cambio) {
    setPrevias(dependencias);
    ajustar();
  }
}
