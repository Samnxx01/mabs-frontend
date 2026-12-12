// Estado y acciones del diálogo de ámbitos de regla contable.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type AmbitoReglaContable } from '@/app/services/reglasContablesService';

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;

/**
 * Listado de ámbitos comerciales con desactivación y eliminación.
 * @param p.open Dispara la carga. @param p.onAmbitosActualizados Aviso tras cada cambio.
 */
export function useAmbitoReglaContableModal({ open, onAmbitosActualizados }: { open: boolean; onAmbitosActualizados?: () => void }) {
  const [ambitos, setAmbitos] = useState<AmbitoReglaContable[]>([]);
  const [loading, setLoading] = useState(false);
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [registroEditar, setRegistroEditar] = useState<AmbitoReglaContable | null>(null);
  const [eliminandoCodigo, setEliminandoCodigo] = useState<string | null>(null);

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      const data = await reglasContablesService.listarAmbitosAdmin();
      setAmbitos(data);
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudieron cargar los ámbitos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
  }, [open, cargar]);

  const handleGuardada = (): void => {
    void cargar();
    onAmbitosActualizados?.();
  };

  const eliminarAmbito = async (ambito: AmbitoReglaContable): Promise<void> => {
    const confirmar = window.confirm(
      ambito.esSistema
        ? `El ámbito "${ambito.codigo}" es del sistema. ¿Desactivarlo?`
        : `¿Eliminar el ámbito "${ambito.codigo}"?`
    );
    if (!confirmar) return;

    if (ambito.esSistema) {
      try {
        setEliminandoCodigo(ambito.codigo);
        await reglasContablesService.actualizarAmbito(ambito.codigo, { estado: false });
        toast.success(`Ámbito "${ambito.codigo}" desactivado.`);
        handleGuardada();
      } catch (error) {
        toast.error(errorMessage(error, 'No se pudo desactivar el ámbito.'));
      } finally {
        setEliminandoCodigo(null);
      }
      return;
    }

    try {
      setEliminandoCodigo(ambito.codigo);
      const { msg } = await reglasContablesService.eliminarAmbito(ambito.codigo);
      toast.success(msg || `Ámbito "${ambito.codigo}" eliminado.`);
      handleGuardada();
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo eliminar el ámbito.'));
    } finally {
      setEliminandoCodigo(null);
    }
  };

  return {
    ambitos,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminandoCodigo,
    handleGuardada,
    eliminarAmbito,
  };
}
