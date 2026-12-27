/**
 * Roles que pueden elegirse como aprobadores de devoluciones (reglas de aprobación y rol por defecto).
 * Adaptador: reutiliza el listado de roles de administración, que el backend ya limita al tenant de la sesión,
 * y lo traduce a opciones { valor, etiqueta } solo con los roles activos.
 * Endpoint: GET /api/seguridad/roles/admin — `{ roles }`. Caché: la pone el hook (useRolesAprobadores).
 * EN: Approver role options adapter over the admin roles listing (tenant-scoped by the backend).
 */
import { listarRolesAdmin, type RolAdminRegistro } from '@/app/services/rolesTenantService';
import type { OpcionSelect } from './catalogosDevolucionService';

/** Traduce un registro de rol a opción; descarta los inactivos o sin id. */
export function mapearRolAprobador(rol: RolAdminRegistro): OpcionSelect | null {
  if (rol.estado === false) return null;
  const valor = String(rol.iud ?? rol._id ?? '').trim();
  if (!valor) return null;
  return { valor, etiqueta: String(rol.nombreRol || valor) };
}

/** Lista los roles aprobadores ordenados por nombre. */
export async function listarRolesAprobadores(): Promise<OpcionSelect[]> {
  const roles = await listarRolesAdmin();
  return roles
    .map(mapearRolAprobador)
    .filter((o): o is OpcionSelect => o !== null)
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'));
}
