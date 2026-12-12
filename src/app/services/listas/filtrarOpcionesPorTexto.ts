/** Opciones cuyo texto indexado (o, si falta, su valor) contiene la búsqueda; sin búsqueda devuelve la lista tal cual. */
export const filtrarOpcionesPorTexto = <T extends { value: string; searchText?: string }>(opciones: T[], busqueda: string): T[] => {
    const aguja = busqueda.trim().toLowerCase();
    if (!aguja) return opciones;
    return opciones.filter((opt) => String(opt.searchText || opt.value || '').toLowerCase().includes(aguja));
};
