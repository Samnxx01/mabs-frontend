// Estado y acciones del catálogo DIAN de medios de pago.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type CatalogoCodigo } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

const DOMINIO = 'DIAN_MEDIOS_PAGO';

const inicial = { codigo: '', nombre: '', descripcion: '' };

const mensajeError = (error: unknown) =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el catálogo DIAN.';

/**
 * Carga, alta, edición y desactivación de los códigos de medios de pago DIAN.
 * @param params.open Dispara la carga al abrir. @param params.onActualizado Aviso tras cada cambio.
 */
export function useCatalogoMediosPagoDianModal({ open, onActualizado }: { open: boolean; onActualizado?: () => void }) {
  const [items, setItems] = useState<CatalogoCodigo[]>([]);
  const [draft, setDraft] = useState(inicial);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editandoCodigo, setEditandoCodigo] = useState<string | null>(null);

  /** Lee el catálogo; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback(async () => {
    try {
      setItems(await reglasContablesService.listarCatalogoCodigosAdmin(DOMINIO));
    } catch (error) {
      toast.error(mensajeError(error));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Recarga marcando `loading` (tras guardar o desactivar). */
  const cargar = useCallback(async () => {
    setLoading(true);
    await leer();
  }, [leer]);

  // Al abrir: reinicia el borrador y marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, leer], () => { if (open) { setDraft(inicial); setLoading(true); } }, { incluirMontaje: true });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    if (open) void leer();
  }, [open, leer]);

  const guardar = async () => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    try {
      setSaving(true);
      if (editandoCodigo) {
        await reglasContablesService.actualizarCatalogoCodigo(DOMINIO, editandoCodigo, { nombre: draft.nombre.trim(), descripcion: draft.descripcion.trim() });
      } else {
        await reglasContablesService.crearCatalogoCodigo({ dominio: DOMINIO, codigo: draft.codigo.trim(), nombre: draft.nombre.trim(), descripcion: draft.descripcion.trim(), metadata: { lista: '15A' } });
      }
      toast.success(editandoCodigo ? 'Medio de pago DIAN actualizado.' : 'Medio de pago DIAN registrado.');
      setDraft(inicial);
      setEditandoCodigo(null);
      await cargar();
      onActualizado?.();
    } catch (error) {
      toast.error(mensajeError(error));
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async (item: CatalogoCodigo) => {
    if (!window.confirm(`¿Desactivar el código DIAN "${item.codigo}"?`)) return;
    try { await reglasContablesService.eliminarCatalogoCodigo(DOMINIO, item.codigo); await cargar(); onActualizado?.(); }
    catch (error) { toast.error(mensajeError(error)); }
  };

  const cambiarEstado = async (item: CatalogoCodigo) => {
    try {
      await reglasContablesService.actualizarCatalogoCodigo(DOMINIO, item.codigo, {
        estado: item.estado === false,
      });
      await cargar();
      onActualizado?.();
    } catch (error) {
      toast.error(mensajeError(error));
    }
  };

  /** Carga el código elegido en el formulario para editarlo. */
  const editar = (item: CatalogoCodigo) => {
    setEditandoCodigo(item.codigo);
    setDraft({ codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion || '' });
  };

  /** Descarta la edición en curso y limpia el formulario. */
  const cancelarEdicion = () => {
    setEditandoCodigo(null);
    setDraft(inicial);
  };

  return {
    editar,
    cancelarEdicion,
    items,
    draft,
    setDraft,
    loading,
    saving,
    editandoCodigo,
    guardar,
    eliminar,
    cambiarEstado,
  };
}
