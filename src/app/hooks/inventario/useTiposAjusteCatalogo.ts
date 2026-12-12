import { useCallback, useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import inventarioService, { type InventarioTipoAjuste } from '@/app/services/inventarioService';
import { toastAjusteError, toastAjusteExito } from '@/app/utils/inventarioAjusteAlerts';

/**
 * Listado y eliminación del catálogo de tipos de ajuste (diálogo de parametrización).
 *
 * - Services: `listarTiposAjusteAdmin` (GET .../ajustes/tipos/admin) y `eliminarTipoAjuste` (DELETE .../ajustes/tipos/{codigo}).
 * - Cuándo: lista cada vez que `open` pasa a true y después de guardar o eliminar; elimina tras `window.confirm`.
 * - Entrega: `tipos`, `loading`, `eliminandoCodigo`, estado del formulario de alta/edición y las acciones.
 * - Errores: aviso toast; no conserva caché ni suscripciones.
 */
export function useTiposAjusteCatalogo({ open, onTiposActualizados }: { open: boolean; onTiposActualizados?: () => void }) {
  const [tipos, setTipos] = useState<InventarioTipoAjuste[]>([]);
  const [loading, setLoading] = useState(false);
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [registroEditar, setRegistroEditar] = useState<InventarioTipoAjuste | null>(null);
  const [eliminandoCodigo, setEliminandoCodigo] = useState<string | null>(null);

  /** Lee los tipos sin marcar `loading` al inicio: lo marca quien llama (efecto de apertura o `cargar`). */
  const leer = useCallback(async (): Promise<void> => {
    try {
      const data = await inventarioService.listarTiposAjusteAdmin();
      setTipos(data);
    } catch (error) {
      console.error('Error cargando tipos de ajuste:', error);
      toastAjusteError(error, 'No se pudieron cargar los tipos de ajuste.');
    } finally {
      setLoading(false);
    }
  }, []);

  /** Vuelve a listar mostrando el estado de carga. */
  const cargar = useCallback(async (): Promise<void> => {
    setLoading(true);
    await leer();
  }, [leer]);

  // Al abrir se marca la carga durante el render; el efecto solo dispara la lectura.
  useAjustarAlCambiar([open], () => { if (open) setLoading(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
    void leer();
  }, [open, leer]);

  const handleGuardado = (): void => {
    void cargar();
    onTiposActualizados?.();
  };

  const abrirCrear = (): void => {
    setRegistroEditar(null);
    setSubmodalOpen(true);
  };

  const abrirEditar = (tipo: InventarioTipoAjuste): void => {
    setRegistroEditar(tipo);
    setSubmodalOpen(true);
  };

  const eliminarTipo = async (tipo: InventarioTipoAjuste): Promise<void> => {
    const confirmar = window.confirm(
      `¿Eliminar el tipo de ajuste "${tipo.codigo}"? Esta acción no se puede deshacer.`
    );
    if (!confirmar) return;

    try {
      setEliminandoCodigo(tipo.codigo);
      const { msg } = await inventarioService.eliminarTipoAjuste(tipo.codigo);
      toastAjusteExito(msg || `Tipo "${tipo.codigo}" eliminado.`);
      handleGuardado();
    } catch (error) {
      console.error('Error eliminando tipo de ajuste:', error);
      toastAjusteError(error, 'No se pudo eliminar el tipo de ajuste.');
    } finally {
      setEliminandoCodigo(null);
    }
  };

  const cambiarSubmodal = (next: boolean): void => {
    setSubmodalOpen(next);
    if (!next) setRegistroEditar(null);
  };

  return {
    tipos, loading, eliminandoCodigo, submodalOpen, registroEditar,
    abrirCrear, abrirEditar, eliminarTipo, handleGuardado, cambiarSubmodal,
  };
}
