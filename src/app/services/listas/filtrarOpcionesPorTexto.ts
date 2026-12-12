/** Opciones cuyo texto indexado (o, si falta, su valor) contiene la búsqueda; sin búsqueda devuelve la lista tal cual. */
export const filtrarOpcionesPorTexto = <T extends { value: string; searchText?: string }>(opciones: T[], busqueda: string): T[] => {
    // La busqueda ignora mayusculas y tildes; no modifica etiquetas ni IDs de seleccion.
    const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const aguja = normalizar(busqueda.trim());
    if (!aguja) return opciones;
    return opciones.filter((opt) => normalizar(String(opt.searchText || opt.value || '')).includes(aguja));
};
