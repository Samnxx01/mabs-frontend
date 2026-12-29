import { useMemo, useState } from 'react';

/** Texto comparable: sin tildes, en minúsculas y sin espacios en los extremos. */
const comparable = (texto: string): string => texto
  .normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

/** Módulos cuyo nombre contiene lo buscado; sin texto devuelve todos. */
export function filtrarPorNombre<T>(modulos: T[], buscado: string, nombreDe: (modulo: T) => string): T[] {
  const texto = comparable(buscado);
  return texto ? modulos.filter((m) => comparable(nombreDe(m) || '').includes(texto)) : modulos;
}

/**
 * Filtro en memoria de las tarjetas de módulos ya cargadas, por su nombre.
 * @returns El texto buscado, su setter y los módulos que coinciden.
 */
export function useFiltroModulosPorNombre<T extends { title: string }>(modulos: T[]) {
  const [nombreBuscado, setNombreBuscado] = useState('');
  const modulosFiltrados = useMemo(
    () => filtrarPorNombre(modulos, nombreBuscado, (m) => m.title),
    [modulos, nombreBuscado],
  );
  return { nombreBuscado, setNombreBuscado, modulosFiltrados };
}
