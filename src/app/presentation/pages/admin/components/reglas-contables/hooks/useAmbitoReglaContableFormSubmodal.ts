// Estado y acciones del formulario de ámbito de regla contable.
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type AmbitoReglaContable } from '@/app/services/reglasContablesService';
import { useTiposReglaContable } from '@/app/hooks/useTiposReglaContable';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import { useGuardarAlcanceFormulario } from '@/app/hooks/useGuardarAlcanceFormulario';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';

type TenantOption = { value: string; label: string };

type DraftAmbito = {
  codigo: string;
  nombre: string;
  descripcion: string;
  tipoReglaCodigo: string;
  estado: boolean;
};

const draftInicial: DraftAmbito = {
  codigo: '',
  nombre: '',
  descripcion: '',
  tipoReglaCodigo: '',
  estado: true,
};

const draftDesdeRegistro = (registro: AmbitoReglaContable): DraftAmbito => ({
  codigo: registro.codigo,
  nombre: registro.nombre,
  descripcion: registro.descripcion ?? '',
  tipoReglaCodigo: registro.tipoReglaCodigo ?? '',
  estado: registro.estado !== false,
});

const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;

/**
 * Alta y edición de un ámbito de regla contable, con selección de tenants al crear.
 * @param p.registro Registro a editar o null para crear. @param p.onGuardada Aviso tras guardar.
 */
export function useAmbitoReglaContableFormSubmodal({ open, onOpenChange, registro, onGuardada }: { open: boolean; onOpenChange: (open: boolean) => void; registro: AmbitoReglaContable | null; onGuardada?: () => void }) {
  const esEdicion = Boolean(registro?.codigo);
  const capacidadAlcance = useAlcanceFormulario(open, 'ambitos-regla-contable');
  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('AMBITO_REGLA_CONTABLE', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);
  const [draft, setDraft] = useState<DraftAmbito>(draftInicial);
  const [submitting, setSubmitting] = useState(false);
  const [tenantOptions, setTenantOptions] = useState<TenantOption[]>([]);
  const [tenantsSel, setTenantsSel] = useState<string[]>([]);
  const { tipos } = useTiposReglaContable({ enabled: open });

  // Al abrir (o cambiar de registro): reinicia borrador y selección durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, registro], () => {
    if (!open) return;
    setDraft(registro ? draftDesdeRegistro(registro) : draftInicial);
    setTenantsSel([]);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    if (!registro) {
      // Tenants de la rama del JWT (tenantjerarquiacounters). Sin selección aplica al tenant actual.
      reglasContablesService.listarTenantsAutorizables()
        .then((data) => setTenantOptions(data.map((t) => ({ value: t.tenantId, label: t.label }))))
        .catch(() => setTenantOptions([]));
    }
  }, [open, registro]);

  const toggleTenant = (id: string): void => {
    capacidadAlcance.marcarSucio(true);
    setTenantsSel((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      const payload = {
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        tipoReglaCodigo: draft.tipoReglaCodigo,
        estado: draft.estado,
      };
      if (esEdicion && registro) {
        const { msg } = await reglasContablesService.actualizarAmbito(registro.codigo, payload);
        toast.success(msg || `Ámbito "${registro.codigo}" actualizado.`);
      } else {
        const { msg } = await reglasContablesService.crearAmbito({
          codigo: draft.codigo.trim(),
          ...payload,
          ...(tenantsSel.length > 0 ? { tenantIds: tenantsSel } : {}),
        });
        toast.success(msg || `Ámbito "${draft.codigo}" registrado.`);
      }
      setDraft(draftInicial);
      onGuardada?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        errorMessage(error, esEdicion ? 'No se pudo actualizar el ámbito.' : 'No se pudo registrar el ámbito.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  /** Al cerrar se descarta el borrador. */
  const cambiarApertura = (abierto: boolean): void => {
    if (!abierto) setDraft(draftInicial);
    onOpenChange(abierto);
  };

  useAjustarAlCambiar([open, esEdicion, capacidadAlcance.preferencia], () => {
    if (open && !esEdicion && capacidadAlcance.preferencia) setTenantsSel(capacidadAlcance.preferencia.tenantIds || []);
  }, { incluirMontaje: true });
  const guardadoAlcance = useGuardarAlcanceFormulario({ formulario: 'ambitos-regla-contable', capacidad: capacidadAlcance,
    onGuardado: onGuardada, valores: { tenantIds: tenantsSel }, bloqueado: submitting || bloqueo.soloLectura });
  return {
    ...guardadoAlcance,
    capacidadAlcance,
    esEdicion,
    bloqueo,
    draft,
    setDraft,
    submitting,
    tenantOptions,
    tenantsSel,
    tipos,
    toggleTenant,
    guardar,
    cambiarApertura,
  };
}
