import { useMemo, useState } from 'react';

/** Texto comparable: sin tildes, en minúsculas y sin espacios en los extremos. */
const comparable = (texto: string): string => texto
  .normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

/**
 * Filtro en memoria de las tarjetas de módulos ya cargadas, por su nombre.
 * @returns El texto buscado, su setter y los módulos que coinciden.
 */
export function useFiltroModulosPorNombre<T extends { title: string }>(modulos: T[]) {
  const [nombreBuscado, setNombreBuscado] = useState('');
  const modulosFiltrados = useMemo(() => {
    const buscado = comparable(nombreBuscado);
    return buscado ? modulos.filter((m) => comparable(m.title || '').includes(buscado)) : modulos;
  }, [modulos, nombreBuscado]);
  return { nombreBuscado, setNombreBuscado, modulosFiltrados };
}
