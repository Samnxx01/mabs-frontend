// Estado y acciones del diálogo de tipos de regla de venta.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasVentasService, { type TipoReglaVentaCatalogo } from '@/app/services/reglasVentasService';

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Listado de tipos de regla de venta con reactivación y eliminación.
 * @param p.open Dispara la carga. @param p.onTiposActualizados Aviso tras cada cambio.
 */
export function useTipoReglaVentaModal({ open, onTiposActualizados }: { open: boolean; onTiposActualizados?: () => void }) {
  const [tipos, setTipos] = useState<TipoReglaVentaCatalogo[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [registroEditar, setRegistroEditar] = useState<TipoReglaVentaCatalogo | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setLoading(true); setErrorCarga('');
      setTipos(await reglasVentasService.listarTiposAdmin());
    } catch (e) {
      setTipos([]); setErrorCarga(errMsg(e, 'No se pudieron cargar los tipos.'));
      toast.error(errMsg(e, 'No se pudieron cargar los tipos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    if (open) void cargar();
  }, [open, cargar]);

  const recargar = (): void => {
    void cargar();
    onTiposActualizados?.();
  };

  const reactivarTipo = async (t: TipoReglaVentaCatalogo): Promise<void> => {
    if (t.editable === false) { toast.info('Este tipo esta compartido para uso; su propietario conserva la edicion.'); return; }
    if (!window.confirm(`¿Reactivar el tipo "${t.codigo}"?`)) return;
    try {
      setEliminando(t.codigo);
      await reglasVentasService.actualizarTipo(t.codigo, { estado: true });
      toast.success(`Tipo "${t.codigo}" reactivado.`);
      recargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo reactivar el tipo.'));
    } finally {
      setEliminando(null);
    }
  };

  const eliminarTipo = async (t: TipoReglaVentaCatalogo): Promise<void> => {
    if (t.editable === false) { toast.info('Este tipo esta compartido para uso; su propietario conserva la edicion.'); return; }
    if (!window.confirm(`¿Eliminar el tipo "${t.codigo}"?`)) return;

    try {
      setEliminando(t.codigo);
      const { msg } = await reglasVentasService.eliminarTipo(t.codigo);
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
    errorCarga,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminando,
    recargar,
    reactivarTipo,
    eliminarTipo,
  };
}
