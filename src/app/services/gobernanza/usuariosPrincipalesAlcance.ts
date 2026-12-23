/**
 * Regla pura: qué usuarios SuperAdmin NO se ofrecen al asignar el alcance de una regla DIOS.
 */
import { ordenarUsuariosComoArbol } from './usuariosArbolPrincipal';

/** Fila de usuario tal como llega en la jerarquía. */
export interface FilaUsuarioSa {
  iud?: unknown;
  _id?: unknown;
  id?: unknown;
  correo?: unknown;
  email?: unknown;
  usuarioPrincipalRol?: unknown;
  /** Corporativo al que pertenece el usuario (se muestra para validar a qué tenant y corporativo corresponde). */
  corporativoAsociado?: { label?: string | null } | null;
  /** Principal del que cuelga el usuario (colección usuarioprincipalrelaciones). */
  principalPadreId?: unknown;
}

/**
 * Ids ocultos: un principal solo se lista si es el de la propia sesión; los demás principales y la sesión no
 * principal no se listan.
 * @param filas Usuarios SuperAdmin de la jerarquía.
 * @param correoSesion Correo del usuario autenticado, en minúsculas.
 */
export const idsUsuariosNoAsignables = (filas: FilaUsuarioSa[], correoSesion: string, esDios = false): Set<string> =>
  // DIOS tiene la llave maestra: todos los usuarios del tenant son asignables (el backend valida la pertenencia).
  esDios ? new Set<string>() : new Set(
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

/** Opción de usuario dentro del árbol de su tenant (reglas y herencias). */
export interface OpcionUsuarioArbol {
  id: string;
  /** «Nombre · correo» con la sangría del nivel; los principales llevan la marca «principal». */
  etiqueta: string;
  /** 0 = raíz del tenant. */
  profundidad: number;
  /** false para los usuarios que no se asignan (principales y la propia sesión): solo dan contexto al árbol. */
  seleccionable: boolean;
  esPrincipal: boolean;
}

const SANGRIA = '\u00A0\u00A0\u00A0';

/**
 * Usuarios activos del tenant ordenados como árbol (el principal y bajo él sus hijos y miembros). Los principales y la
 * sesión siguen sin ser asignables, pero se muestran para que se vea de quién depende cada usuario.
 * @param filas Usuarios SuperAdmin de la jerarquía.
 * @param correoSesion Correo del usuario autenticado, en minúsculas.
 * @param tenantSuperAdminId Tenant cuyos usuarios se listan.
 * @param esDios La sesión es DIOS: puede parametrizar a cualquier usuario de ese tenant, también a los principales.
 */
export const opcionesUsuariosEnArbol = (
  filas: FilaUsuarioNoPrincipal[],
  correoSesion: string,
  tenantSuperAdminId: string,
  esDios = false,
): OpcionUsuarioArbol[] => {
  const esSesion = (u: FilaUsuarioNoPrincipal): boolean =>
    Boolean(correoSesion) && String(u.correo || u.email || '').trim().toLowerCase() === correoSesion;
  const delTenant = filas
    .filter((u) => u.estado !== false && String(u.tenantSuperAdminId || '') === tenantSuperAdminId)
    .map((u) => ({ ...u, iud: idDeFila(u), principalPadreId: u.principalPadreId ? String(u.principalPadreId) : null }))
    .filter((u) => u.iud);
  return ordenarUsuariosComoArbol(
    delTenant.map((u) => ({ ...u, usuarioPrincipalRol: u.usuarioPrincipalRol === true })),
  ).map((u) => {
    const esPrincipal = u.usuarioPrincipalRol === true;
    const corporativo = u.corporativoAsociado?.label ? ` · ${u.corporativoAsociado.label}` : '';
    const base = `${u.nombre ? `${u.nombre} · ` : ''}${u.correo || u.email || u.iud}${corporativo}`;
    return {
      id: u.iud,
      etiqueta: `${SANGRIA.repeat(Math.min(u.profundidad, 6))}${u.profundidad ? '└ ' : ''}${base}${esPrincipal ? ' · principal' : ''}`,
      profundidad: u.profundidad,
      // DIOS (llave maestra) puede elegir a cualquiera del tenant, principales incluidos; el resto, solo no principales.
      seleccionable: esDios ? true : esPrincipal ? esSesion(u) : !esSesion(u),
      esPrincipal,
    };
  });
};
