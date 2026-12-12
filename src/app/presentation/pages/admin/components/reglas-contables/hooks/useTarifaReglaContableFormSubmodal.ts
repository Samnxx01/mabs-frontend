// Estado y acciones del formulario de tarifa contable.
import { useState } from 'react';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import reglasContablesService, { type TarifaReglaContable } from '@/app/services/reglasContablesService';
import { useAmbitosReglaContable } from '@/app/hooks/useAmbitosReglaContable';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

type Draft = {
  codigo: string;
  nombre: string;
  descripcion: string;
  valor: string;
  ambitoCodigo: string;
  estado: boolean;
};

const inicial: Draft = {
  codigo: '', nombre: '', descripcion: '', valor: '0', ambitoCodigo: '', estado: true,
};

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Alta y edición de una tarifa contable (0 a 100 %).
 * @param p.registro Registro a editar o null para crear. @param p.ambitosRefreshKey Fuerza la recarga de ámbitos.
 */
export function useTarifaReglaContableFormSubmodal({ open, onOpenChange, registro, onGuardada, ambitosRefreshKey }: { open: boolean; onOpenChange: (open: boolean) => void; registro: TarifaReglaContable | null; onGuardada?: () => void; ambitosRefreshKey: number }) {
  const esEdicion = Boolean(registro?.codigo);
  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TARIFA_REGLA_CONTABLE', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<Draft>(inicial);
  const [submitting, setSubmitting] = useState(false);
  const { ambitos } = useAmbitosReglaContable({ refreshKey: ambitosRefreshKey });

  // Al abrir (o cambiar el registro) el borrador parte de los valores del registro, o del inicial si es alta.
  useAjustarAlCambiar([open, registro], () => {
    if (!open) return;
    setDraft(
      registro
        ? {
            codigo: registro.codigo,
            nombre: registro.nombre,
            descripcion: registro.descripcion ?? '',
            valor: String(registro.valor ?? 0),
            ambitoCodigo: registro.ambitoCodigo ?? '',
            estado: registro.estado !== false,
          }
        : inicial
    );
  }, { incluirMontaje: true });

  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    const valor = Number(draft.valor);
    if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
      toast.error('El valor debe estar entre 0 y 100.');
      return;
    }
    try {
      setSubmitting(true);
      const body = {
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        valor,
        ambitoCodigo: draft.ambitoCodigo.trim(),
        estado: draft.estado,
      };
      if (esEdicion && registro) {
        const { msg } = await reglasContablesService.actualizarTarifa(registro.codigo, body);
        toast.success(msg || 'Tarifa actualizada.');
      } else {
        const { msg } = await reglasContablesService.crearTarifa({ codigo: draft.codigo.trim(), ...body });
        toast.success(msg || 'Tarifa registrada.');
      }
      onGuardada?.();
      onOpenChange(false);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo guardar la tarifa.'));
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
    submitting,
    ambitos,
    guardar,
    cambiarApertura,
  };
}
