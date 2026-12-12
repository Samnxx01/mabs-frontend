import { useEffect, useState } from 'react';
import inventarioService, { type InventarioTipoAjuste, type TipoAjuste } from '@/app/services/inventarioService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { toastAjusteError, toastAjusteExito } from '@/app/utils/inventarioAjusteAlerts';

type DraftTipo = {
  codigo: string;
  nombre: string;
  direccion: TipoAjuste;
  descripcion: string;
  estado: boolean;
};

const draftInicial: DraftTipo = {
  codigo: '',
  nombre: '',
  direccion: 'POSITIVO',
  descripcion: '',
  estado: true,
};

const draftDesdeRegistro = (registro: InventarioTipoAjuste): DraftTipo => ({
  codigo: registro.codigo,
  nombre: registro.nombre,
  direccion: registro.direccion,
  descripcion: registro.descripcion ?? '',
  estado: registro.estado !== false,
});

type ParametrosTipoAjusteForm = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  registro: InventarioTipoAjuste | null;
  onGuardado?: () => void;
};

/**
 * Formulario de alta y edición de un tipo de ajuste.
 *
 * - Services: `crearTipoAjuste` (POST /api/inventario/ajustes/tipos) o `actualizarTipoAjuste` (PUT .../{codigo}).
 * - Cuándo: solo al guardar. No pide datos al abrir.
 * - Dependencias: reinicia el borrador al cambiar `open` o `registro`; en edición toma el bloqueo TIPO_AJUSTE.
 * - Entrega: `draft`, `setDraft`, `submitting`, `bloqueo`, `esEdicion`, `guardar` y `handleOpenChange`.
 * - Al desmontar: lo que libere `useBloqueoFormulario`.
 */
export function useTipoAjusteForm({ open, onOpenChange, registro, onGuardado }: ParametrosTipoAjusteForm) {
  const esEdicion = Boolean(registro?.codigo);
  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TIPO_AJUSTE', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<DraftTipo>(draftInicial);
  const [submitting, setSubmitting] = useState(false);

  // El borrador se reinicia al abrir o cambiar de registro: se ajusta durante el render comparando con el valor previo.
  const [previo, setPrevio] = useState<{ open: boolean; registro: typeof registro } | null>(null);
  if (!previo || previo.open !== open || previo.registro !== registro) {
    setPrevio({ open, registro });
    if (open) setDraft(registro ? draftDesdeRegistro(registro) : draftInicial);
  }

  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toastAjusteError(null, 'Código y nombre son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      if (esEdicion && registro) {
        const { msg } = await inventarioService.actualizarTipoAjuste(registro.codigo, {
          nombre: draft.nombre.trim(),
          direccion: draft.direccion,
          descripcion: draft.descripcion.trim(),
          estado: draft.estado,
        });
        toastAjusteExito(msg || `Tipo de ajuste "${registro.codigo}" actualizado.`);
      } else {
        const { msg } = await inventarioService.crearTipoAjuste({
          codigo: draft.codigo.trim(),
          nombre: draft.nombre.trim(),
          direccion: draft.direccion,
          descripcion: draft.descripcion.trim(),
          estado: draft.estado,
        });
        toastAjusteExito(msg || `Tipo de ajuste "${draft.codigo}" registrado correctamente.`);
      }
      setDraft(draftInicial);
      onGuardado?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error guardando tipo de ajuste:', error);
      toastAjusteError(
        error,
        esEdicion ? 'No se pudo actualizar el tipo de ajuste.' : 'No se pudo registrar el tipo de ajuste.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenChange = (next: boolean): void => {
    if (!next) setDraft(draftInicial);
    onOpenChange(next);
  };

  return { esEdicion, bloqueo, draft, setDraft, submitting, guardar, handleOpenChange };
}
