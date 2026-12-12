// Estado y acciones del formulario de tipo de regla contable.
import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import reglasContablesService, { type CatalogoCodigo, type TipoReglaContableCatalogo } from '@/app/services/reglasContablesService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

type Draft = { codigo: string; nombre: string; descripcion: string; codigoDian: string; estado: boolean };

const inicial: Draft = { codigo: '', nombre: '', descripcion: '', codigoDian: '', estado: true };

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Alta y edición de un tipo de regla contable, con códigos DIAN y bloqueo concurrente.
 * @param p.registro Registro a editar o null para crear. @param p.onGuardada Aviso tras guardar.
 */
export function useTipoReglaContableFormSubmodal({ open, onOpenChange, registro, onGuardada }: { open: boolean; onOpenChange: (open: boolean) => void; registro: TipoReglaContableCatalogo | null; onGuardada?: () => void }) {
  const esEdicion = Boolean(registro?.codigo);
  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TIPO_REGLA_CONTABLE', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<Draft>(inicial);
  const [codigosDian, setCodigosDian] = useState<CatalogoCodigo[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Al abrir (o cambiar el registro) el borrador parte de los valores del registro, o del inicial si es alta.
  useAjustarAlCambiar([open, registro], () => {
    if (!open) return;
    setDraft(
      registro
        ? {
            codigo: registro.codigo,
            nombre: registro.nombre,
            descripcion: registro.descripcion ?? '',
            codigoDian: registro.codigoDian ?? '',
            estado: registro.estado !== false,
          }
        : inicial
    );
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open) return;
    reglasContablesService.listarCatalogoCodigos('DIAN_TRIBUTOS')
      .then((data) => setCodigosDian(data))
      .catch(() => setCodigosDian([]));
  }, [open]);

  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      const body = {
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        codigoDian: draft.codigoDian,
        estado: draft.estado,
      };
      if (esEdicion && registro) {
        const { msg } = await reglasContablesService.actualizarTipo(registro.codigo, body);
        toast.success(msg || 'Tipo actualizado.');
      } else {
        const { msg } = await reglasContablesService.crearTipo({ codigo: draft.codigo.trim(), ...body });
        toast.success(msg || 'Tipo registrado.');
      }
      onGuardada?.();
      onOpenChange(false);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo guardar el tipo.'));
    } finally {
      setSubmitting(false);
    }
  };

  /** Al cerrar se descarta el borrador. */
  const cambiarApertura = (abierto: boolean): void => {
    if (!abierto) setDraft(inicial);
    onOpenChange(abierto);
  };

  return {
    esEdicion,
    bloqueo,
    draft,
    setDraft,
    codigosDian,
    submitting,
    guardar,
    cambiarApertura,
  };
}
