import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import inventarioService, { type InventarioConfigTarjeta } from '@/app/services/inventarioService';
import {
  inventarioTabsDesdeTarjetasDinamicas,
  inventarioTenantSuperAdminIdDesdeUsuario,
  type InventarioJwtScopeUserLike,
  type InventarioTabValue,
} from '@/app/config/inventarioModulosCatalog';

type UseInventarioTarjetasDinamicasResult = {
  tarjetas: InventarioConfigTarjeta[];
  /** Pestañas para `InventarioMenuTabs` (API o catálogo + JWT). */
  menuTabs: Array<{ value: InventarioTabValue; label: string }>;
  /** true si el menú viene de GET `/config/tarjetas`. */
  menuTabsDesdeApi: boolean;
  loading: boolean;
  refreshTarjetas: () => Promise<void>;
};

/**
 * GET `/api/inventario/config/tarjetas` — misma fuente para ConfigInventario y InventarioMenuTabs.
 */
export function useInventarioTarjetasDinamicas(
  user: InventarioJwtScopeUserLike | null | undefined,
): UseInventarioTarjetasDinamicasResult {
  const [tarjetas, setTarjetas] = useState<InventarioConfigTarjeta[]>([]);
  const [loading, setLoading] = useState(true);

  const tenantSuperAdminId = useMemo(
    () => inventarioTenantSuperAdminIdDesdeUsuario(user),
    [user],
  );

  /** Lee las tarjetas sin marcar `loading` al inicio: lo marca quien llama (cambio de alcance o `refreshTarjetas`). */
  const leerTarjetas = useCallback(async () => {
    try {
      const data = await inventarioService.listarTarjetasConfig(tenantSuperAdminId);
      setTarjetas(data);
    } catch {
      setTarjetas([]);
    } finally {
      setLoading(false);
    }
  }, [tenantSuperAdminId]);

  const refreshTarjetas = useCallback(async () => {
    setLoading(true);
    await leerTarjetas();
  }, [leerTarjetas]);

  // Al cambiar el alcance del tenant se vuelve a mostrar la carga durante el render (en el montaje ya nace en true).
  useAjustarAlCambiar([tenantSuperAdminId], () => setLoading(true));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
    void leerTarjetas();
  }, [leerTarjetas]);

  useEffect(() => {
    const handleRoutesUpdated = (): void => {
      void refreshTarjetas();
    };
    window.addEventListener('admin-routes-updated', handleRoutesUpdated);
    return () => window.removeEventListener('admin-routes-updated', handleRoutesUpdated);
  }, [refreshTarjetas]);

  const menuTabs = useMemo(
    () => inventarioTabsDesdeTarjetasDinamicas(tarjetas, user),
    [tarjetas, user],
  );

  return {
    tarjetas,
    menuTabs,
    menuTabsDesdeApi: menuTabs.length > 0,
    loading,
    refreshTarjetas,
  };
}
