import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import {
  postCreacionAdminTenantGlobalSincronizarUsuario,
  getPermisosCreacionAdminTenantGlobal,
} from '@/app/services/admin/usuarioHerenciaEstadoService';

/**
 * Consulta si el usuario ya tiene herencia activa en su tenant SuperAdmin y permite sincronizar su regla.
 * @returns Estado de la consulta, indicador de sincronización y la acción.
 */
export function useUsuarioHerencia(tenantSuperAdminId: string, usuarioId: string) {
  const [estado, setEstado] = useState<{ cargando: boolean; total: number | null }>({ cargando: Boolean(tenantSuperAdminId && usuarioId), total: null });
  const [recarga, setRecarga] = useState(0);
  const [sincronizando, setSincronizando] = useState(false);

  const sincronizar = async (): Promise<void> => {
    setSincronizando(true);
    try {
      const res = await postCreacionAdminTenantGlobalSincronizarUsuario(usuarioId);
      toast.success(String(res?.msg || 'Herencia sincronizada desde la regla del usuario.'));
      setRecarga((n) => n + 1);
    } catch (error) {
      toast.error(String((error as { message?: string } | null)?.message || 'No se pudo sincronizar la herencia del usuario.'));
    } finally {
      setSincronizando(false);
    }
  };

  // Al cambiar el tenant, el usuario o la recarga se reinicia el estado durante el render (cargando solo si hay ambos ids).
  useAjustarAlCambiar([tenantSuperAdminId, usuarioId, recarga], () => {
    setEstado({ cargando: Boolean(tenantSuperAdminId && usuarioId), total: null });
  });

  useEffect(() => {
    if (!tenantSuperAdminId || !usuarioId) return undefined;
    let activo = true;
    const qs = new URLSearchParams({
      soloActivos: 'true',
      soloMios: 'false',
      usuarioId: normalizePublicIdForApi(usuarioId),
      tenantSuperTenant: normalizePublicIdForApi(tenantSuperAdminId),
    });
    getPermisosCreacionAdminTenantGlobal(qs)
      .then((res) => {
        if (!activo) return;
        const filas = [res?.data, res?.items, res?.herencias].find(Array.isArray) as unknown[] | undefined;
        setEstado({ cargando: false, total: (filas ?? []).length });
      })
      .catch(() => { if (activo) setEstado({ cargando: false, total: null }); });
    return () => { activo = false; };
  }, [tenantSuperAdminId, usuarioId, recarga]);

  return { estado, sincronizando, sincronizar };
}
