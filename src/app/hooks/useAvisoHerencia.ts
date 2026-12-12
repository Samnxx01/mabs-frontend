/**
 * @module
 * Verifica si la herencia del tenant autoriza la vista administrativa actual.
 */
import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { shouldShowAdminHerenciaSinPermisoAlert } from '@/app/services/routeService';

type Veredicto = { ruta: string; sinPermiso: boolean };

/**
 * `null` mientras no haya respuesta para ESTA ruta; `true` si no tiene permiso.
 * El resultado se guarda junto a su ruta: la vista nueva nunca se monta con el permiso de la anterior
 * (antes se montaba, se desmontaba y volvía a montarse, y cargaba sus datos dos veces).
 */
export function useAvisoHerencia(pathname: string): boolean | null {
  const [veredicto, setVeredicto] = useState<Veredicto | null>(null);

  // Al cambiar de ruta se descarta lo anterior (durante el render): volver atrás también se verifica de nuevo.
  useAjustarAlCambiar([pathname], () => setVeredicto((previo) => (previo?.ruta === pathname ? previo : null)));

  useEffect(() => {
    let activo = true;
    const verificar = async (): Promise<void> => {
      let sinPermiso = false;
      try {
        sinPermiso = await shouldShowAdminHerenciaSinPermisoAlert(pathname);
      } catch (error) {
        console.error('[MABS][AdminLayout] Error verificando permisos', { pathname, error });
      }
      if (activo) setVeredicto({ ruta: pathname, sinPermiso });
    };
    void verificar();
    return () => {
      activo = false;
    };
  }, [pathname]);

  return veredicto?.ruta === pathname ? veredicto.sinPermiso : null;
}
