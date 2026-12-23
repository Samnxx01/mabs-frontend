/**
 * Árbol de jerarquía entre usuarios: cada usuario cuelga del principal (padre) que lo designa o del que depende
 * (los miembros no principales dependen del principal raíz de su rol y tenant). Regla pura, sin React ni HTTP.
 */

/** Campos mínimos para armar el árbol. */
export interface FilaConPrincipal {
  iud: string;
  /** Principal del que cuelga el usuario (viene de la colección de relaciones entre principales). */
  principalPadreId?: string | null;
  usuarioPrincipalRol?: boolean;
}

/** Fila con su posición en el árbol. */
export type FilaEnArbol<T extends FilaConPrincipal> = T & {
  /** 0 = raíz (sin padre visible en la lista). */
  profundidad: number;
  /** Cantidad de usuarios que cuelgan directamente de este. */
  hijosDirectos: number;
};

/**
 * Ordena las filas en profundidad (padre, luego sus hijos) y calcula la profundidad de cada una.
 * - Si el padre no está en la lista (otro nivel, filtrado por la búsqueda o fuera de alcance) la fila queda como raíz.
 * - Los principales van antes que los miembros del mismo padre; a igual condición se conserva el orden recibido.
 * - Un ciclo de datos (A→B→A) no cuelga la pantalla: sus filas se muestran como raíces.
 * @param filas Usuarios ya filtrados que se van a mostrar.
 * @returns Las mismas filas con `profundidad` y `hijosDirectos`.
 */
export function ordenarUsuariosComoArbol<T extends FilaConPrincipal>(filas: T[]): FilaEnArbol<T>[] {
  const porId = new Map(filas.map((fila) => [String(fila.iud), fila]));
  const padreDe = (fila: T): string | null => {
    const padre = String(fila.principalPadreId ?? '').trim();
    return padre && padre !== String(fila.iud) && porId.has(padre) ? padre : null;
  };

  // Un ciclo se detecta subiendo por los padres: quien no llega a una raíz se trata como raíz.
  const enCiclo = (fila: T): boolean => {
    const visto = new Set<string>([String(fila.iud)]);
    let actual = padreDe(fila);
    while (actual) {
      if (visto.has(actual)) return true;
      visto.add(actual);
      actual = padreDe(porId.get(actual)!);
    }
    return false;
  };

  const hijos = new Map<string, T[]>();
  const raices: T[] = [];
  for (const fila of filas) {
    const padre = padreDe(fila);
    if (!padre || enCiclo(fila)) raices.push(fila);
    else hijos.set(padre, [...(hijos.get(padre) ?? []), fila]);
  }

  const principalesPrimero = (a: T, b: T) => Number(b.usuarioPrincipalRol === true) - Number(a.usuarioPrincipalRol === true);
  const resultado: FilaEnArbol<T>[] = [];
  const recorrer = (fila: T, profundidad: number) => {
    const lista = [...(hijos.get(String(fila.iud)) ?? [])].sort(principalesPrimero);
    resultado.push({ ...fila, profundidad, hijosDirectos: lista.length });
    lista.forEach((hijo) => recorrer(hijo, profundidad + 1));
  };
  [...raices].sort(principalesPrimero).forEach((raiz) => recorrer(raiz, 0));
  return resultado;
}
