/**
 * Reglas puras sobre qué puede hacer el usuario con los representantes legales y cómo se listan.
 */

/** Datos del usuario de sesión que determinan el alcance. */
export interface UsuarioConAlcance {
  rol?: unknown;
  tenantSuperAdminId?: unknown;
  tenantGlobalId?: unknown;
  tenantCorporativoId?: unknown;
  auth?: {
    tenantScope?: {
      tenantSuperAdminId?: unknown;
      tenantGlobalId?: unknown;
      tenantCorporativoId?: unknown;
    } | null;
  } | null;
}

export interface RepresentanteListado {
  _id?: string;
  iud?: string;
  nombre_representante_legal?: string;
  cargo_representante_legal?: string;
}

/** Permisos efectivos: gestionar (desactivar), eliminar y ver la descripción del alcance. */
export const resolverAlcanceRepresentante = (user: UsuarioConAlcance | null | undefined) => {
  const tenantScope = user?.auth?.tenantScope || {};
  const tenantSuperAdminId = String(user?.tenantSuperAdminId || tenantScope?.tenantSuperAdminId || '').trim();
  const tenantGlobalId = String(user?.tenantGlobalId || tenantScope?.tenantGlobalId || '').trim();
  const tenantCorporativoId = String(user?.tenantCorporativoId || tenantScope?.tenantCorporativoId || '').trim();
  const userRol = String(user?.rol || '').toUpperCase();
  const isSystemSuperAdmin = ['DIOS', 'DESAROLLADOR'].includes(userRol);
  const isSuperAdmin = (!!tenantSuperAdminId && !tenantGlobalId) || isSystemSuperAdmin;
  const isTenantCorporativo = !!tenantCorporativoId;
  const isTenantGlobal = !!tenantGlobalId && !isTenantCorporativo;

  return {
    canManage: isSuperAdmin || isTenantGlobal,
    canDelete: isSuperAdmin,
    showDescription: isSuperAdmin,
  };
};

/** Opciones del selector «Nombre - Cargo», descartando los registros sin id. */
export const opcionesRepresentante = (representantes: RepresentanteListado[]): { id: string; label: string }[] =>
  representantes
    .map((representante) => {
      const id = String(representante?._id || representante?.iud || '').trim();
      if (!id) return null;

      const nombre = representante?.nombre_representante_legal || id;
      const cargo = representante?.cargo_representante_legal ? ` - ${representante.cargo_representante_legal}` : '';
      return { id, label: `${nombre}${cargo}` };
    })
    .filter((item): item is { id: string; label: string } => item !== null);
