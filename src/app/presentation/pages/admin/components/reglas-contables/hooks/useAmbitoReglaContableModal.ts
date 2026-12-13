// Estado y acciones del diálogo de ámbitos de regla contable.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type AmbitoReglaContable } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';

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

  /** Lee los ámbitos; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback((): Promise<void> => reglasContablesService.listarAmbitosAdmin()
    .then((data) => { setAmbitos(data); })
    .catch((error) => {
      toast.error(errorMessage(error, 'No se pudieron cargar los ámbitos.'));
    })
    .finally(() => { setLoading(false); }), []);

  /** Recarga marcando `loading` (acciones). */
  const cargar = useCallback((): Promise<void> => {
    setLoading(true);
    return leer();
  }, [leer]);

  // Al abrir: marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, leer], () => { if (open) setLoading(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    void leer();
  }, [open, leer]);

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
