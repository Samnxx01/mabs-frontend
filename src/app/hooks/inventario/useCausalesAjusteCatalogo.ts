import { useCallback, useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import inventarioService, { type InventarioCausalAjuste } from '@/app/services/inventarioService';
import { toastAjusteError, toastAjusteExito } from '@/app/utils/inventarioAjusteAlerts';

/**
 * Listado y eliminación del catálogo de causales de ajuste (diálogo de parametrización).
 *
 * - Services: `listarCausalesAjusteAdmin` y `listarTiposMovimientoAdmin` en paralelo (GET .../ajustes/causales/admin y
 *   GET /api/inventario/tipos-movimiento/admin); `eliminarCausalAjuste` (DELETE .../ajustes/causales/{codigo}).
 * - Cuándo: lista cada vez que `open` pasa a true y después de guardar o eliminar.
 * - Entrega: `causales` (con tipo de movimiento resuelto), `loading`, estados de edición y borrado, y las acciones.
 * - Errores: aviso toast; no conserva caché ni suscripciones.
 */
export function useCausalesAjusteCatalogo({ open, onCausalesActualizadas }: { open: boolean; onCausalesActualizadas?: () => void }) {
  const [causales, setCausales] = useState<InventarioCausalAjuste[]>([]);
  const [loading, setLoading] = useState(false);
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [registroEditar, setRegistroEditar] = useState<InventarioCausalAjuste | null>(null);
  const [editorInstance, setEditorInstance] = useState(0);
  const [registroEliminar, setRegistroEliminar] = useState<InventarioCausalAjuste | null>(null);
  const [eliminandoCodigo, setEliminandoCodigo] = useState<string | null>(null);

  /** Lee las causales sin marcar `loading` al inicio: lo marca quien llama (efecto de apertura o `cargar`). */
  const leer = useCallback(async (): Promise<void> => {
    try {
      const [data, tiposMovimiento] = await Promise.all([
        inventarioService.listarCausalesAjusteAdmin(),
        inventarioService.listarTiposMovimientoAdmin(),
      ]);
      const tiposPorId = new Map(
        tiposMovimiento.flatMap((tipo) => {
          const ids = [tipo.iud, tipo._id].map((id) => String(id || '')).filter(Boolean);
          return ids.map((id) => [id, tipo] as const);
        }),
      );
      setCausales(data.map((causal) => {
        const referenciaId = String(
          causal.tipoMovimientoReferenciaId
          || (typeof causal.tipoMovimientoId === 'string' ? causal.tipoMovimientoId : '')
          || '',
        );
        const tipoMovimiento = causal.tipoMovimiento || tiposPorId.get(referenciaId) || null;
        return {
          ...causal,
          tipoMovimiento,
          tipoMovimientoRelacionValida: Boolean(tipoMovimiento),
        };
      }));
    } catch (error) {
      console.error('Error cargando causales de ajuste:', error);
      toastAjusteError(error, 'No se pudieron cargar las causales.');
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

  const handleGuardada = (): void => {
    void cargar();
    onCausalesActualizadas?.();
  };

  const abrirCrear = (): void => {
    setRegistroEditar(null);
    setEditorInstance((actual) => actual + 1);
    setSubmodalOpen(true);
  };

  const abrirEditar = (causal: InventarioCausalAjuste): void => {
    setRegistroEditar({ ...causal });
    setEditorInstance((actual) => actual + 1);
    setSubmodalOpen(true);
  };

  const eliminarCausal = async (): Promise<void> => {
    const causal = registroEliminar;
    if (!causal) return;
    try {
      setEliminandoCodigo(causal.codigo);
      const { msg } = await inventarioService.eliminarCausalAjuste(causal.codigo);
      toastAjusteExito(msg || `Causal "${causal.codigo}" eliminada.`);
      setRegistroEliminar(null);
      handleGuardada();
    } catch (error) {
      console.error('Error eliminando causal:', error);
      toastAjusteError(error, 'No se pudo eliminar la causal.');
    } finally {
      setEliminandoCodigo(null);
    }
  };

  const cambiarSubmodal = (next: boolean): void => {
    setSubmodalOpen(next);
    if (!next) setRegistroEditar(null);
  };

  return {
    causales, loading, submodalOpen, registroEditar, editorInstance, registroEliminar, setRegistroEliminar,
    eliminandoCodigo, abrirCrear, abrirEditar, eliminarCausal, handleGuardada, cambiarSubmodal,
  };
}
