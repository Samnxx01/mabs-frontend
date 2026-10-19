/** true si el usuario de la sesión es del rol DIOS (el único que puede "enseñar" vínculos API → vista). */
export const esUsuarioDios = (user: unknown): boolean => {
  const u = user as any;
  return [u?.rolInfo?.nombre, u?.auth?.rol?.nombre, u?.auth?.tenantScope?.rol?.nombre, u?.rol, u?.role]
    .some((valor) => typeof valor === 'string' && valor.trim().toUpperCase() === 'DIOS');
};
