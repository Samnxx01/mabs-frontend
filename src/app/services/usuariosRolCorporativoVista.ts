/**
 * Utilidades puras del listado de usuarios con rol corporativo: filtrado, conteos, presencia y mensajes.
 * No hacen peticiones ni guardan estado.
 */
import type { UsuarioRolCorporativoItem } from '@/app/services/tenantUsuariosService';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';

/**
 * Filtra por correo o rol, sin distinguir mayúsculas.
 * @param usuarios Listado completo.
 * @param busqueda Texto escrito por el usuario; vacío devuelve el listado completo.
 * @returns Usuarios que coinciden.
 */
export function filtrarUsuariosRolCorporativo(
  usuarios: UsuarioRolCorporativoItem[],
  busqueda: string,
): UsuarioRolCorporativoItem[] {
  const q = busqueda.trim().toLowerCase();
  if (!q) return usuarios;
  return usuarios.filter(
    (u) =>
      String(u.correo || '').toLowerCase().includes(q) ||
      String(u.rol || '').toLowerCase().includes(q),
  );
}

/** Igual que `filtrarUsuariosRolCorporativo`, buscando además por origen (resumen de usuarios). */
export function filtrarUsuariosPorCorreoRolUOrigen(
  usuarios: UsuarioRolCorporativoItem[],
  busqueda: string,
): UsuarioRolCorporativoItem[] {
  const q = busqueda.trim().toLowerCase();
  if (!q) return usuarios;
  return usuarios.filter(
    (u) =>
      String(u.correo || '').toLowerCase().includes(q) ||
      String(u.rol || '').toLowerCase().includes(q) ||
      String(u.origen || '').toLowerCase().includes(q),
  );
}

/** Cuenta los usuarios con permisos de cliente pendientes de sincronizar. */
export function contarPendientesSync(usuarios: UsuarioRolCorporativoItem[]): number {
  return usuarios.filter((u) => u.permisosClientePendiente).length;
}

/**
 * Indica si el usuario está conectado, buscando por id público o por correo.
 * @param usuario Fila del listado.
 * @param clavesEnLinea Claves de presencia (ids y correos en minúsculas).
 */
export function estaUsuarioEnLinea(
  usuario: UsuarioRolCorporativoItem,
  clavesEnLinea: ReadonlySet<string>,
): boolean {
  const id = resolveEntityPublicId(usuario).trim().toLowerCase();
  return clavesEnLinea.has(id) || clavesEnLinea.has(String(usuario.correo || '').trim().toLowerCase());
}

/**
 * Texto de confirmación tras aplicar el marco a un usuario.
 * @param mensaje Mensaje del backend; tiene prioridad.
 * @param herenciaId Id de la herencia de cliente enlazada, si la hubo.
 */
export function mensajeSyncUsuario(mensaje?: string, herenciaId?: string): string {
  return mensaje || (herenciaId
    ? `Herencia cliente ${herenciaId.slice(-8)} enlazada.`
    : 'Permisos aplicados al usuario');
}
