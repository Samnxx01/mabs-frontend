// Estado y acciones del alta/edición de métodos de pago.
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import metodoPagoService, { type MedioPagoDian, type MetodoPagoCatalogo, type ModoBancosMetodoPago } from '@/app/services/metodoPagoService';
import reglasContablesService, { type CatalogoCodigo } from '@/app/services/reglasContablesService';
import { useBancosColombiaCatalogo } from '@/app/hooks/useBancosColombiaCatalogo';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

type Draft = {
  codigo: string;
  nombre: string;
  descripcion: string;
  medioPagoDian: MedioPagoDian;
  estado: boolean;
  modoBancos: ModoBancosMetodoPago;
  bancosAsociados: string[];
};

const inicial: Draft = {
  codigo: '', nombre: '', descripcion: '', medioPagoDian: '', estado: true, modoBancos: 'NINGUNO', bancosAsociados: [],
};

const errMsg = (e: unknown, f: string): string => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Formulario de método de pago: carga de medios DIAN y bancos, bloqueo de edición concurrente y guardado.
 * @param p.registro Método a editar o null para crear. @param p.onGuardada Aviso tras guardar.
 */
export function useMetodoPagoFormSubmodal({ open, onOpenChange, registro, onGuardada }: { open: boolean; onOpenChange: (open: boolean) => void; registro: MetodoPagoCatalogo | null; onGuardada?: () => void }) {
  const esEdicion = Boolean(registro?.codigo);
  // Mientras se edita un método existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('METODO_PAGO', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<Draft>(inicial);
  const [submitting, setSubmitting] = useState(false);
  const [mediosDian, setMediosDian] = useState<CatalogoCodigo[]>([]);
  const { bancos: bancosCatalogo } = useBancosColombiaCatalogo();
  const bancosActivos = bancosCatalogo.filter((banco) => banco.estado);

  const cargarMediosDian = async (): Promise<void> => {
    try {
      setMediosDian(await reglasContablesService.listarCatalogoCodigos('DIAN_MEDIOS_PAGO'));
    } catch {
      setMediosDian([]);
    }
  };

  // Al abrir (o cambiar de registro): carga el borrador durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, registro], () => {
    if (!open) return;
    setDraft(
      registro
        ? {
            codigo: registro.codigo,
            nombre: registro.nombre,
            descripcion: registro.descripcion ?? '',
            medioPagoDian: registro.medioPagoDian ?? '',
            estado: registro.estado !== false,
            modoBancos: registro.modoBancos ?? (registro.esPse ? 'MULTIPLE' : 'NINGUNO'),
            bancosAsociados: registro.bancosAsociados ?? registro.bancosPse ?? [],
          }
        : inicial
    );
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargarMediosDian();
  }, [open, registro]);

  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim() || !draft.medioPagoDian) {
      toast.error('Código, nombre y medio de pago DIAN son obligatorios.');
      return;
    }
    if (draft.modoBancos === 'UNICO' && draft.bancosAsociados.length !== 1) {
      toast.error('Seleccione exactamente una entidad bancaria.');
      return;
    }
    if (draft.modoBancos === 'MULTIPLE' && draft.bancosAsociados.length === 0) {
      toast.error('Seleccione al menos una entidad bancaria.');
      return;
    }
    try {
      setSubmitting(true);
      const body = {
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        medioPagoDian: draft.medioPagoDian,
        estado: draft.estado,
        esPse: draft.codigo.trim().toUpperCase() === 'PSE',
        modoBancos: draft.modoBancos,
        bancosAsociados: draft.modoBancos === 'NINGUNO' ? [] : draft.bancosAsociados,
      };
      if (esEdicion && registro) {
        const { msg } = await metodoPagoService.actualizar(registro.codigo, body);
        toast.success(msg || 'Método de pago actualizado.');
      } else {
        const { msg } = await metodoPagoService.crear({
          codigo: draft.codigo.trim(),
          ...body,
        });
        toast.success(msg || 'Método de pago registrado.');
      }
      onGuardada?.();
      onOpenChange(false);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo guardar el método de pago.'));
    } finally {
      setSubmitting(false);
    }
  };

  /** El código PSE activa por defecto el grupo de varios bancos. */
  const cambiarCodigo = (codigo: string) => {
    setDraft((p) => ({
      ...p,
      codigo,
      modoBancos: codigo.trim().toUpperCase() === 'PSE' && p.modoBancos === 'NINGUNO'
        ? 'MULTIPLE'
        : p.modoBancos,
    }));
  };

  /** Sin asociación bancaria se descartan los bancos elegidos. */
  const cambiarModoBancos = (value: string) => {
    setDraft((p) => ({
      ...p,
      modoBancos: value as ModoBancosMetodoPago,
      bancosAsociados: value === 'NINGUNO' ? [] : p.bancosAsociados,
    }));
  };

  /** Selecciona todos los bancos activos, o limpia si ya estaban todos. */
  const alternarTodosLosBancos = () => {
    setDraft((p) => ({
      ...p,
      bancosAsociados: p.bancosAsociados.length === bancosActivos.length
        ? []
        : bancosActivos.map((banco) => banco.sfcId),
    }));
  };

  const marcarBanco = (sfcId: string, marcado: boolean) => {
    setDraft((p) => ({
      ...p,
      bancosAsociados: marcado
        ? [...new Set([...p.bancosAsociados, sfcId])]
        : p.bancosAsociados.filter((id) => id !== sfcId),
    }));
  };

  /** Al cerrar se descarta el borrador. */
  const cambiarApertura = (abierto: boolean) => {
    if (!abierto) setDraft(inicial);
    onOpenChange(abierto);
  };

  return {
    esEdicion,
    bloqueo,
    draft,
    setDraft,
    submitting,
    mediosDian,
    bancosActivos,
    guardar,
    cambiarCodigo,
    cambiarModoBancos,
    alternarTodosLosBancos,
    marcarBanco,
    cambiarApertura,
  };
}
