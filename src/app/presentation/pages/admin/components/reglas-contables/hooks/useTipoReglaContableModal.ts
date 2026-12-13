// Estado y acciones del diálogo de tipos de regla contable.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type TipoReglaContableCatalogo } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Listado de tipos de regla contable con reactivación, desactivación y eliminación.
 * @param p.open Dispara la carga. @param p.onTiposActualizados Aviso tras cada cambio.
 */
export function useTipoReglaContableModal({ open, onTiposActualizados }: { open: boolean; onTiposActualizados?: () => void }) {
  const [tipos, setTipos] = useState<TipoReglaContableCatalogo[]>([]);
  const [loading, setLoading] = useState(false);
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [registroEditar, setRegistroEditar] = useState<TipoReglaContableCatalogo | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);

  /** Lee los tipos; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback((): Promise<void> => reglasContablesService.listarTiposAdmin()
    .then((lista) => { setTipos(lista); })
    .catch((e) => {
      toast.error(errMsg(e, 'No se pudieron cargar los tipos.'));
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
    if (open) void leer();
  }, [open, leer]);

  const recargar = (): void => {
    void cargar();
    onTiposActualizados?.();
  };

  const reactivarTipo = async (t: TipoReglaContableCatalogo): Promise<void> => {
    if (!window.confirm(`¿Reactivar el tipo "${t.codigo}"?`)) return;
    try {
      setEliminando(t.codigo);
      await reglasContablesService.actualizarTipo(t.codigo, { estado: true });
      toast.success(`Tipo "${t.codigo}" reactivado.`);
      recargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo reactivar el tipo.'));
    } finally {
      setEliminando(null);
    }
  };

  const eliminarTipo = async (t: TipoReglaContableCatalogo): Promise<void> => {
    const esSistema = Boolean(t.esSistema);
    const confirmar = window.confirm(
      esSistema
        ? `El tipo "${t.codigo}" es del sistema. ¿Desactivarlo?`
        : `¿Eliminar el tipo "${t.codigo}"?`
    );
    if (!confirmar) return;

    if (esSistema) {
      try {
        setEliminando(t.codigo);
        await reglasContablesService.actualizarTipo(t.codigo, { estado: false });
        toast.success(`Tipo "${t.codigo}" desactivado.`);
        recargar();
      } catch (e) {
        toast.error(errMsg(e, 'No se pudo desactivar el tipo.'));
      } finally {
        setEliminando(null);
      }
      return;
    }

    try {
      setEliminando(t.codigo);
      const { msg } = await reglasContablesService.eliminarTipo(t.codigo);
      toast.success(msg || `Tipo "${t.codigo}" eliminado.`);
      recargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo eliminar el tipo.'));
    } finally {
      setEliminando(null);
    }
  };

  return {
    tipos,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminando,
    cargar,
    reactivarTipo,
    eliminarTipo,
  };
}
