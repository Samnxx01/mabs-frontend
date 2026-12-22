import { useCallback, useState } from 'react';
import { toast } from 'react-toastify';
import { postTomarHerenciaDelRol } from '@/app/services/gobernanza/herenciaRolUsuarioService';

/**
 * En «Actualizar herencias», un usuario sin herencia propia puede elegirse: toma la herencia de su rol y, al recargar
 * el listado, aparece con su herencia para editarla como cualquier otra.
 * @param recargar Vuelve a pedir las herencias del tenant elegido.
 */
export function useTomarHerenciaDelRol(recargar: () => void) {
  const [procesando, setProcesando] = useState(false);

  const tomar = useCallback(async (usuarioId: string, tenantSuperAdminId: string) => {
    if (!usuarioId || !tenantSuperAdminId || procesando) return;
    setProcesando(true);
    try {
      toast.success(await postTomarHerenciaDelRol(usuarioId, tenantSuperAdminId));
      recargar();
    } catch (error) {
      toast.error(String((error as Error)?.message || 'No se pudo asignar la herencia del rol.'));
    } finally {
      setProcesando(false);
    }
  }, [procesando, recargar]);

  return { tomar, procesando };
}
