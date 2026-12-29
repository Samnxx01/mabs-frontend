import { useState } from 'react';
import { toast } from 'react-toastify';
import { upsertGobernanzaModulo } from '../gobernanzaModuloService';
import { prepararGuardadoModulo, type DatosGuardadoModulo } from './reglasModuloParametrizar';

type Opciones = DatosGuardadoModulo & {
  recargarConfig: (opts?: { aplicarPrincipal?: boolean }) => Promise<void>;
  onMenuRefresh?: () => void | Promise<void>;
  onSaved?: () => void;
};

/** Guarda la configuración del módulo y recarga el modal y el menú. */
export function useGuardadoModuloParametrizar({ recargarConfig, onMenuRefresh, onSaved, ...datos }: Opciones) {
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    const preparado = prepararGuardadoModulo(datos);
    if ('error' in preparado) {
      toast.error(preparado.error);
      return;
    }
    const { nombre, body } = preparado;

    setGuardando(true);
    try {
      await upsertGobernanzaModulo(body);
      toast.success(
        datos.configSlug?.trim()
          ? `Menú «${nombre}» actualizado en gobernanzaModuloConfigs.`
          : `Menú «${nombre}» guardado en gobernanzaModuloConfigs.`
      );
      // Se refresca la lista sin volver a cargar en el formulario la configuración anterior.
      await recargarConfig({ aplicarPrincipal: false });
      await onMenuRefresh?.();
      onSaved?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setGuardando(false);
    }
  };

  return { guardando, guardar };
}
