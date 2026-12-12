// Estado y acciones del diálogo de tarifas contables.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type TarifaReglaContable } from '@/app/services/reglasContablesService';
import { useTiposReglaContable } from '@/app/hooks/useTiposReglaContable';

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Listado de tarifas con reactivación, desactivación y eliminación.
 * @param p.open Dispara la carga. @param p.onTarifasActualizadas Aviso tras cada cambio.
 * @param p.tiposRefreshKey Fuerza la recarga de las etiquetas de tipo.
 */
export function useTarifaReglaContableModal({ open, onTarifasActualizadas, tiposRefreshKey }: { open: boolean; onTarifasActualizadas?: () => void; tiposRefreshKey: number }) {
  const [tarifas, setTarifas] = useState<TarifaReglaContable[]>([]);
  const [loading, setLoading] = useState(false);
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [registroEditar, setRegistroEditar] = useState<TarifaReglaContable | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const { labelPorCodigo: labelTipo } = useTiposReglaContable({ refreshKey: tiposRefreshKey });

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setTarifas(await reglasContablesService.listarTarifasAdmin());
    } catch (e) {
      toast.error(errMsg(e, 'No se pudieron cargar las tarifas.'));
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
    onTarifasActualizadas?.();
  };

  const reactivarTarifa = async (t: TarifaReglaContable): Promise<void> => {
    if (!window.confirm(`¿Reactivar la tarifa "${t.codigo}"?`)) return;
    try {
      setEliminando(t.codigo);
      await reglasContablesService.actualizarTarifa(t.codigo, { estado: true });
      toast.success(`Tarifa "${t.codigo}" reactivada.`);
      recargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo reactivar la tarifa.'));
    } finally {
      setEliminando(null);
    }
  };

  const eliminarTarifa = async (t: TarifaReglaContable): Promise<void> => {
    const esSistema = Boolean(t.esSistema);
    const confirmar = window.confirm(
      esSistema
        ? `La tarifa "${t.codigo}" es del sistema. ¿Desactivarla?`
        : `¿Eliminar la tarifa "${t.codigo}"?`
    );
    if (!confirmar) return;

    if (esSistema) {
      try {
        setEliminando(t.codigo);
        await reglasContablesService.actualizarTarifa(t.codigo, { estado: false });
        toast.success(`Tarifa "${t.codigo}" desactivada.`);
        recargar();
      } catch (e) {
        toast.error(errMsg(e, 'No se pudo desactivar la tarifa.'));
      } finally {
        setEliminando(null);
      }
      return;
    }

    try {
      setEliminando(t.codigo);
      const { msg } = await reglasContablesService.eliminarTarifa(t.codigo);
      toast.success(msg || `Tarifa "${t.codigo}" eliminada.`);
      recargar();
    } catch (e) {
      const mensaje = errMsg(e, 'No se pudo eliminar la tarifa.');
      if (/sistema|desactívela/i.test(mensaje)) {
        try {
          await reglasContablesService.actualizarTarifa(t.codigo, { estado: false });
          toast.success(`Tarifa "${t.codigo}" desactivada (registro del sistema).`);
          recargar();
          return;
        } catch {
          /* usar mensaje original */
        }
      }
      toast.error(mensaje);
    } finally {
      setEliminando(null);
    }
  };

  return {
    tarifas,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminando,
    labelTipo,
    cargar,
    reactivarTarifa,
    eliminarTarifa,
  };
}
