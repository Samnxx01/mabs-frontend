/**
 * Reglas puras de quién ve una pantalla o un botón según la sesión (§ Componentes sin lógica).
 * Solo deciden lo que se pinta: el permiso real lo valida siempre el servidor.
 */
import { esRolDiosExacto, esUsuarioDios } from '@/app/utils/esDios';

/** El botón de desbloqueo de formularios lo ven DIOS y los usuarios principales de su rol. */
export const puedeDesbloquearFormularios = (user: unknown): boolean => {
  const u = user as { usuarioPrincipalRol?: unknown } | null | undefined;
  return Boolean(user) && (esUsuarioDios(user) || u?.usuarioPrincipalRol === true);
};

/** Roles que entran a las rutas privadas que exigen panel de administración (comparación exacta). */
export const puedeEntrarPanelAdmin = (role: unknown): boolean =>
  role === 'ADMIN' || role === 'DESARROLLADOR' || esRolDiosExacto(role);
