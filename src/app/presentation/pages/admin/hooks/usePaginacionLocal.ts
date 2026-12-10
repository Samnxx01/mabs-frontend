import { useEffect, useState } from 'react';

export const OPCIONES_POR_PAGINA = [10, 25, 50];

/**
 * Parte en páginas una lista que ya está completa en el navegador.
 * Vuelve a la primera página cuando cambia `reiniciarCon` (p. ej. el texto buscado) o el tamaño de página.
 */
export function usePaginacionLocal<T>(lista: T[], reiniciarCon: unknown) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(OPCIONES_POR_PAGINA[0]);

  useEffect(() => setPagina(1), [reiniciarCon, porPagina]);

  const total = lista.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  // Si la lista se acorta (p. ej. al eliminar) no se queda en una página vacía.
  const actual = Math.min(pagina, totalPaginas);
  const inicio = (actual - 1) * porPagina;

  return {
    visibles: lista.slice(inicio, inicio + porPagina),
    pagina: actual,
    totalPaginas,
    porPagina,
    total,
    desde: total ? inicio + 1 : 0,
    hasta: Math.min(inicio + porPagina, total),
    irA: (destino: number) => setPagina(Math.min(Math.max(destino, 1), totalPaginas)),
    setPorPagina,
  };
}
