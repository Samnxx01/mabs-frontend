import { useState } from 'react';

/** Paginacion de listas ya recibidas dentro de una rama; conserva todos sus acumulados. */
export function usePaginaRed<T>(items: T[], limite = 10) {
  const [solicitada, setPagina] = useState(1);
  const paginas = Math.ceil(items.length / limite);
  const pagina = Math.min(solicitada, paginas || 1);
  return { items: items.slice((pagina - 1) * limite, pagina * limite), pagina, paginas,
    total: items.length, limite, cambiarPagina: setPagina };
}
