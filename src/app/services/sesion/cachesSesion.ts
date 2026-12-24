/**
 * Registro de cachés en memoria cuyo contenido depende de quién tiene la sesión. Cada módulo registra su limpiador al
 * cargarse y se ejecutan todos cuando cambia la identidad (login, logout u otra pestaña). No tiene dependencias.
 */
const limpiadores = new Set<() => void>();

export const registrarCacheSesion = (limpiar: () => void): void => {
  limpiadores.add(limpiar);
};

export const limpiarCachesSesion = (): void => {
  limpiadores.forEach((limpiar) => limpiar());
};
