import { useEffect, useState } from 'react';
import inventarioService, { type InventarioCausalAjuste, type InventarioTipoMovimiento } from '@/app/services/inventarioService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { toastAjusteError, toastAjusteExito } from '@/app/utils/inventarioAjusteAlerts';

type DraftCausal = {
  codigo: string;
  nombre: string;
  descripcion: string;
  tipoMovimientoId: string;
  estado: boolean;
};

const draftInicial: DraftCausal = {
  codigo: '',
  nombre: '',
  descripcion: '',
  tipoMovimientoId: '',
  estado: true,
};

const resolverTipoMovimientoId = (causal: InventarioCausalAjuste): string => {
  if (causal.tipoMovimientoReferenciaId) return causal.tipoMovimientoReferenciaId;
  if (causal.tipoMovimiento) return String(causal.tipoMovimiento.iud || causal.tipoMovimiento._id || '');
  const relacion = causal.tipoMovimientoId;
  if (typeof relacion === 'string') return relacion;
  return String(relacion?.iud || relacion?._id || '');
};

const draftDesdeRegistro = (registro: InventarioCausalAjuste): DraftCausal => ({
  codigo: registro.codigo,
  nombre: registro.nombre,
  descripcion: registro.descripcion ?? '',
  tipoMovimientoId: resolverTipoMovimientoId(registro),
  estado: registro.estado !== false,
});

type ParametrosCausalAjusteForm = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  registro: InventarioCausalAjuste | null;
  onGuardada?: () => void;
};

/**
 * Formulario de alta y edición de una causal de ajuste.
 *
 * - Services: `listarTiposMovimientoAdmin` (GET /api/inventario/tipos-movimiento/admin), `crearCausalAjuste`
 *   (POST .../ajustes/causales) o `actualizarCausalAjuste` (PUT .../ajustes/causales/{codigo}).
 * - Cuándo: pide los tipos de movimiento cada vez que se abre (sin caché) y guarda por acción del usuario.
 * - Dependencias: `open` y `registro`; en edición toma el bloqueo CAUSAL_AJUSTE.
 * - Entrega: `draft`, `setDraft`, `tiposMovimiento` (sin inactivos), `submitting`, `bloqueo` y las acciones.
 */
export function useCausalAjusteForm({ open, onOpenChange, registro, onGuardada }: ParametrosCausalAjusteForm) {
  const esEdicion = Boolean(registro?.codigo);
  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('CAUSAL_AJUSTE', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<DraftCausal>(draftInicial);
  const [submitting, setSubmitting] = useState(false);
  const [tiposMovimiento, setTiposMovimiento] = useState<InventarioTipoMovimiento[]>([]);

  // El borrador se reinicia al abrir o cambiar de registro: se ajusta durante el render comparando con el valor previo.
  const [previo, setPrevio] = useState<{ open: boolean; registro: typeof registro } | null>(null);
  if (!previo || previo.open !== open || previo.registro !== registro) {
    setPrevio({ open, registro });
    if (open) setDraft(registro ? draftDesdeRegistro(registro) : draftInicial);
  }

  useEffect(() => {
    if (!open) return;
    void inventarioService.listarTiposMovimientoAdmin()
      .then((tipos) => setTiposMovimiento(tipos.filter((tipo) => tipo.estado !== false)))
      .catch((error) => toastAjusteError(error, 'No se pudieron cargar los tipos de movimiento.'));
  }, [open, registro]);

  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim() || !draft.tipoMovimientoId) {
      toastAjusteError(null, 'Código, nombre y tipo de movimiento son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      if (esEdicion && registro) {
        const { msg } = await inventarioService.actualizarCausalAjuste(registro.codigo, {
          nombre: draft.nombre.trim(),
          descripcion: draft.descripcion.trim(),
          tipoMovimientoId: draft.tipoMovimientoId,
          estado: draft.estado,
        });
        toastAjusteExito(msg || `Causal "${registro.codigo}" actualizada.`);
      } else {
        const { msg } = await inventarioService.crearCausalAjuste({
          codigo: draft.codigo.trim(),
          nombre: draft.nombre.trim(),
          descripcion: draft.descripcion.trim(),
          tipoMovimientoId: draft.tipoMovimientoId,
          estado: draft.estado,
        });
        toastAjusteExito(msg || `Causal "${draft.codigo}" registrada correctamente.`);
      }
      setDraft(draftInicial);
      onGuardada?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error guardando causal:', error);
      toastAjusteError(
        error,
        esEdicion ? 'No se pudo actualizar la causal.' : 'No se pudo registrar la causal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenChange = (next: boolean): void => {
    if (!next) setDraft(draftInicial);
    onOpenChange(next);
  };

  return { esEdicion, bloqueo, draft, setDraft, submitting, tiposMovimiento, guardar, handleOpenChange };
}
