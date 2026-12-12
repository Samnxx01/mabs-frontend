
/** Usuario de sesión: solo los campos que se leen para diagnosticar el rol (cada uno puede faltar). */
type UsuarioSesion = {
  rolInfo?: { nombre?: unknown } | null;
  auth?: { rol?: { nombre?: unknown } | null; tenantScope?: { rol?: { nombre?: unknown } | null } | null } | null;
  rol?: unknown;
  role?: unknown;
  [campo: string]: unknown;
} | null | undefined;

/** Roles que trae la sesión, por campo, para ver de dónde sale cada uno. */
export const rolesDeSesion = (usuario: UsuarioSesion): Record<string, string | null> => {
  const texto = (valor: unknown): string | null =>
    typeof valor === 'string' && valor.trim() ? valor.trim() : null;
  return {
    'rolInfo.nombre': texto(usuario?.rolInfo?.nombre),
    'auth.rol.nombre': texto(usuario?.auth?.rol?.nombre),
    'auth.tenantScope.rol.nombre': texto(usuario?.auth?.tenantScope?.rol?.nombre),
    rol: texto(usuario?.rol),
    role: texto(usuario?.role),
  };
};
