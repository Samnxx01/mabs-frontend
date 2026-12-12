/**
 * Regla pura: qué usuarios SuperAdmin NO se ofrecen al asignar el alcance de una regla DIOS.
 */

/** Fila de usuario tal como llega en la jerarquía. */
export interface FilaUsuarioSa {
  iud?: unknown;
  _id?: unknown;
  id?: unknown;
  correo?: unknown;
  email?: unknown;
  usuarioPrincipalRol?: unknown;
}

/**
 * Ids ocultos: un principal solo se lista si es el de la propia sesión; los demás principales y la sesión no
 * principal no se listan.
 * @param filas Usuarios SuperAdmin de la jerarquía.
 * @param correoSesion Correo del usuario autenticado, en minúsculas.
 */
export const idsUsuariosNoAsignables = (filas: FilaUsuarioSa[], correoSesion: string): Set<string> =>
  new Set(
    filas
      .filter((u) => {
        const esSesion = Boolean(correoSesion) && String(u?.correo ?? u?.email ?? '').trim().toLowerCase() === correoSesion;
        return u?.usuarioPrincipalRol === true ? !esSesion : esSesion;
      })
      .map((u) => String(u.iud || u._id || u.id || '').trim())
      .filter(Boolean),
  );

/** Fila de usuario SuperAdmin con los datos que se muestran en el selector. */
export interface FilaUsuarioNoPrincipal extends FilaUsuarioSa {
  nombre?: unknown;
  estado?: unknown;
  tenantSuperAdminId?: unknown;
}

const idDeFila = (u: FilaUsuarioNoPrincipal): string => String(u.iud || u._id || u.id || '').trim();

/**
 * Usuarios activos del tenant que se pueden tomar desde reglas. Un principal solo se lista si es el de la propia
 * sesión (JWT); quien no es principal y es la propia sesión tampoco se lista.
 */
export const usuariosNoPrincipalesDelTenant = <T extends FilaUsuarioNoPrincipal>(
  filas: T[],
  correoSesion: string,
  tenantSuperAdminId: string,
): T[] => {
  const esSesion = (u: T): boolean =>
    Boolean(correoSesion) && String(u.correo || u.email || '').trim().toLowerCase() === correoSesion;
  const esListable = (u: T): boolean => (u.usuarioPrincipalRol === true ? esSesion(u) : !esSesion(u));
  return filas.filter((u) =>
    u.estado !== false
    && esListable(u)
    && String(u.tenantSuperAdminId || '') === tenantSuperAdminId);
};

/** Opciones «Nombre · correo» (se descartan los usuarios sin id). */
export const opcionesUsuarioNoPrincipal = (usuarios: FilaUsuarioNoPrincipal[]): { id: string; etiqueta: string }[] =>
  usuarios
    .map((u) => ({ id: idDeFila(u), etiqueta: `${u.nombre ? `${u.nombre} · ` : ''}${u.correo || u.email || idDeFila(u)}` }))
    .filter((o) => o.id);
