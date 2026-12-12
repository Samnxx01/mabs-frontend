/** Página visible de las filas (la página pedida se acota al total). */
export function paginarFilas<T>(filas: T[], pagina: number, tamano: number) {
    const totalPaginas = Math.max(1, Math.ceil(filas.length / tamano));
    const paginaActual = Math.min(pagina, totalPaginas);
    const desde = (paginaActual - 1) * tamano;
    return { totalPaginas, paginaActual, desde, visibles: filas.slice(desde, desde + tamano) };
}
