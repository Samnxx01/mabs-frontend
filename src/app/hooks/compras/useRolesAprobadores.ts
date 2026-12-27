/**
 * Opciones de roles aprobadores para el editor de niveles y el rol aprobador por defecto.
 * - Petición: listarRolesAprobadores (GET /api/seguridad/roles/admin) solo si `habilitado`.
 * - Caché: comprasCacheStore, clave `CLAVES_COMPRAS.rolesAprobadores`, TTL 5 min (los roles cambian poco).
 * - Limpieza: useConsultaCache libera la clave al desmontar.
 * EN: Approver role options hook (cached).
 */
import { listarRolesAprobadores } from '@/app/services/compras/rolesAprobadoresService';
import { CLAVES_COMPRAS } from '@/app/stores/comprasCacheStore';
import { useConsultaCache } from './useConsultaCache';

const TTL_ROLES_MS = 5 * 60_000;

/** @param habilitado `false` no consulta (pestañas que no editan roles). */
export function useRolesAprobadores(habilitado = true) {
  const consulta = useConsultaCache(CLAVES_COMPRAS.rolesAprobadores, () => listarRolesAprobadores(), { habilitado, ttlMs: TTL_ROLES_MS });
  return { roles: consulta.data ?? [], cargando: consulta.cargando, error: consulta.error, recargar: consulta.recargar };
}
