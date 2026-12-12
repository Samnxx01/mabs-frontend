/*
 * Aquí viven las variantes de «¿esto es DIOS?» que estaban repetidas en componentes y hooks.
 * NO se unifican: cada una normaliza distinto y cambiar de variante cambia quién cuenta como DIOS.
 * Ninguna acepta alias (`Dios_Raiz`, `DIOS-RAIZ`): solo la palabra completa.
 */

/** Ignora mayúsculas y espacios en los extremos (`' dios '` cuenta). Los valores falsos no cuentan. */
export const esRolDiosRecortado = (rol: unknown): boolean => String(rol || '').trim().toUpperCase() === 'DIOS';

/** Ignora mayúsculas pero NO recorta espacios (`' DIOS '` no cuenta). */
export const esRolDiosSinRecortar = (rol: unknown): boolean => String(rol ?? '').toUpperCase() === 'DIOS';

/** Comparación estricta: solo la cadena exacta `'DIOS'` (ni minúsculas, ni espacios, ni objetos). */
export const esRolDiosExacto = (rol: unknown): boolean => rol === 'DIOS';

/** Rol principal de la sesión (`role` y, solo si es nulo, `rol`), sin recortar espacios. */
export const esRolPrincipalSesionDios = (user: unknown): boolean => {
  const u = user as { role?: unknown; rol?: unknown } | null | undefined;
  return esRolDiosSinRecortar(u?.role ?? u?.rol);
};

/** true si el usuario de la sesión es del rol DIOS (el único que puede "enseñar" vínculos API → vista). */
export const esUsuarioDios = (user: unknown): boolean => {
  const u = user as {
    rolInfo?: { nombre?: unknown };
    auth?: { rol?: { nombre?: unknown }; tenantScope?: { rol?: { nombre?: unknown } } };
    rol?: unknown;
    role?: unknown;
  } | null | undefined;
  return [u?.rolInfo?.nombre, u?.auth?.rol?.nombre, u?.auth?.tenantScope?.rol?.nombre, u?.rol, u?.role]
    .some((valor) => typeof valor === 'string' && valor.trim().toUpperCase() === 'DIOS');
};
