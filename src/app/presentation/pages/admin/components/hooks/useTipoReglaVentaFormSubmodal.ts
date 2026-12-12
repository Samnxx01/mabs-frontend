// Estado y acciones del formulario de tipo de regla de venta.
import { useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import reglasVentasService, { type ComportamientoTipoReglaVenta, type TipoReglaVentaCatalogo } from '@/app/services/reglasVentasService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import type { AlcanceFormulario } from '@/app/services/alcanceFormularioService';
import { prepararPayloadAlcance } from '@/app/services/seleccionAlcanceFormulario';
import { useGuardarAlcanceFormulario } from '@/app/hooks/useGuardarAlcanceFormulario';

type Draft = AlcanceFormulario & {
  codigo: string;
  nombre: string;
  descripcion: string;
  comportamiento: ComportamientoTipoReglaVenta;
  orden: string;
  estado: boolean;
};

const inicial: Draft = {
  codigo: '',
  nombre: '',
  descripcion: '',
  comportamiento: 'LIMITE_CANTIDAD',
  orden: '0',
  estado: true,
};

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Alta y edición de un tipo de regla de venta.
 * @param p.registro Registro a editar o null para crear. @param p.onGuardada Aviso tras guardar.
 */
export function useTipoReglaVentaFormSubmodal({ open, onOpenChange, registro, onGuardada }: { open: boolean; onOpenChange: (open: boolean) => void; registro: TipoReglaVentaCatalogo | null; onGuardada?: () => void }) {
  const esEdicion = Boolean(registro?.codigo);
  const alcance = useAlcanceFormulario(open, 'tipos-regla-venta');
  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TIPO_REGLA_VENTA', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<Draft>(inicial);
  const [tenantRegistroId, setTenantRegistroId] = useState(registro?.tenantId);
  const [submitting, setSubmitting] = useState(false);

  // Al abrir (o cambiar el registro) el borrador parte de los valores del registro, o del inicial si es alta.
  useAjustarAlCambiar([open, registro], () => {
    if (!open) return;
    setTenantRegistroId(registro?.tenantId);
    setDraft(
      registro
        ? {
            codigo: registro.codigo,
            tenantPropietarioId: registro.tenantId,
            tenantIds: registro.tenantIds || [],
            nombre: registro.nombre,
            descripcion: registro.descripcion ?? '',
            comportamiento: registro.comportamiento,
            orden: String(registro.orden ?? 0),
            estado: registro.estado !== false,
          }
        : inicial,
    );
  }, { incluirMontaje: true });
  useAjustarAlCambiar([open, esEdicion, alcance.preferencia], () => {
    if (open && !esEdicion && alcance.preferencia) setDraft(prev => ({ ...prev, ...alcance.preferencia }));
  }, { incluirMontaje: true });

  const guardar = async (): Promise<void> => {
    if (alcance.loading) { toast.info('Espera a que termine de cargar el alcance.'); return; }
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Codigo y nombre son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      const body = prepararPayloadAlcance({
        tenantId: tenantRegistroId,
        tenantPropietarioId: draft.tenantPropietarioId || tenantRegistroId || alcance.tenantId,
        tenantIds: draft.tenantIds || [],
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        comportamiento: draft.comportamiento,
        orden: Number(draft.orden) || 0,
        estado: draft.estado,
      }, alcance);
      if (esEdicion && registro) {
        const { msg } = await reglasVentasService.actualizarTipo(registro.codigo, body);
        toast.success(msg || 'Tipo actualizado.');
      } else {
        const { msg } = await reglasVentasService.crearTipo({ codigo: draft.codigo.trim(), ...body });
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
    if (!abierto) alcance.marcarSucio(false);
    if (!abierto) setDraft(inicial);
    onOpenChange(abierto);
  };

  const { guardarAlcance: guardarSoloAlcance, guardandoAlcance } = useGuardarAlcanceFormulario({
    formulario: 'tipos-regla-venta', capacidad: alcance, valores: draft, tenantOriginal: tenantRegistroId,
    bloqueado: submitting || bloqueo.soloLectura, onGuardado: onGuardada,
    guardarRegistro: esEdicion && registro ? async campos => {
      const { data } = await reglasVentasService.actualizarTipo(registro.codigo, { ...campos, tenantId: tenantRegistroId });
      setTenantRegistroId(data.tenantId);
    } : undefined,
  });
  return {
    guardarSoloAlcance,
    guardandoAlcance,
    cambiarAlcance: (seleccion: AlcanceFormulario) => {
      alcance.marcarSucio(true);
      setDraft(prev => ({ ...prev, ...seleccion }));
    },
    esEdicion,
    alcance,
    bloqueo,
    draft,
    setDraft,
    submitting,
    guardar,
    cambiarApertura,
  };
}
