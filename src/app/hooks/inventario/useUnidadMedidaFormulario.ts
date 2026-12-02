import { useState } from 'react';
import { toast } from 'react-toastify';
import type { InventarioTipoUnidadMedida, InventarioUnidadMedida, TipoUnidadMedida } from '@/app/services/inventarioService';
import type { UnidadMedidaDraft } from '@/app/types/inventarioProductosPresentacion';

function formatFactorDisplay(value: number): string {
  if (!Number.isFinite(value)) return '';
  const abs = Math.abs(value);
  if (abs >= 1e-3 && abs < 1e6) return value.toLocaleString('es-CO', { maximumFractionDigits: 12 });
  return String(value);
}

type ParametrosUnidadMedidaFormulario = {
  draft: UnidadMedidaDraft;
  unidades: InventarioUnidadMedida[];
  tiposUnidad: InventarioTipoUnidadMedida[];
  onDraftChange: (draft: UnidadMedidaDraft) => void;
  onCreateTipoUnidad: (payload: { codigo?: string; nombre: string; descripcion?: string }) => Promise<InventarioTipoUnidadMedida>;
};

/**
 * Lógica del formulario de unidades de medida.
 *
 * - Services: ninguno directo. `onCreateTipoUnidad` la entrega `hooks/useInventario`
 *   (POST /api/inventario/tipos-unidad-medida).
 * - Cuándo: solo por acción del usuario; no pide datos.
 * - Dependencias: borrador, unidades y tipos recibidos por props.
 * - Entrega: cambios del borrador (`patch`, `update`), alta de tipo de unidad con su estado de guardado y diálogos,
 *   tipos activos, candidatas a unidad base del mismo tipo y texto de ayuda de la conversión.
 * - Al desmontar: nada que limpiar.
 */
export function useUnidadMedidaFormulario({
  draft,
  unidades,
  tiposUnidad,
  onDraftChange,
  onCreateTipoUnidad,
}: ParametrosUnidadMedidaFormulario) {
  const [tipoModalOpen, setTipoModalOpen] = useState(false);
  const [tipoListModalOpen, setTipoListModalOpen] = useState(false);
  const [tipoSaving, setTipoSaving] = useState(false);
  const [tipoDraft, setTipoDraft] = useState({ codigo: '', nombre: '', descripcion: '' });

  const patch = (partial: Partial<UnidadMedidaDraft>): void => {
    let next: UnidadMedidaDraft = { ...draft, ...partial };
    if (partial.esUnidadBaseInventario === true) {
      next = { ...next, unidadBaseRelacionadaId: '', factorConversionHaciaBase: '' };
    }
    onDraftChange(next);
  };

  const update = (field: keyof UnidadMedidaDraft, value: string | boolean): void => {
    patch({ [field]: value } as Partial<UnidadMedidaDraft>);
  };

  const crearTipoUnidad = async (): Promise<void> => {
    const nombre = tipoDraft.nombre.trim();
    const codigo = tipoDraft.codigo.trim().toUpperCase();
    if (!nombre) {
      toast.error('El nombre del tipo de unidad es obligatorio.');
      return;
    }

    try {
      setTipoSaving(true);
      const saved = await onCreateTipoUnidad({
        ...(codigo ? { codigo } : {}),
        nombre,
        descripcion: tipoDraft.descripcion.trim(),
      });
      patch({ tipoUnidad: saved.codigo });
      setTipoDraft({ codigo: '', nombre: '', descripcion: '' });
      setTipoModalOpen(false);
      toast.success('Tipo de unidad creado.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo crear el tipo de unidad.');
    } finally {
      setTipoSaving(false);
    }
  };

  const tipoActual = (draft.tipoUnidad || 'UNIDAD') as TipoUnidadMedida;
  const tiposActivos = tiposUnidad.filter((tipo) => tipo.estado);

  const candidatosBase = unidades.filter((u) => {
    if (draft._id && u._id === draft._id) return false;
    if (!u.estado) return false;
    const esBase = u.esUnidadBaseInventario !== false;
    if (!esBase) return false;
    const t = u.tipoUnidad || 'UNIDAD';
    return t === tipoActual;
  });

  const unidadBaseSeleccionada = unidades.find((u) => u._id === draft.unidadBaseRelacionadaId);
  const factorNum = Number(String(draft.factorConversionHaciaBase).replace(',', '.'));
  const codigoPreview = draft.codigo.trim().toUpperCase();
  const ayudaConversion =
    unidadBaseSeleccionada &&
    codigoPreview &&
    Number.isFinite(factorNum) &&
    factorNum > 0
      ? `1 ${codigoPreview} = ${formatFactorDisplay(factorNum)} ${unidadBaseSeleccionada.codigo}`
      : null;

  return {
    tipoModalOpen, setTipoModalOpen, tipoListModalOpen, setTipoListModalOpen, tipoSaving, tipoDraft, setTipoDraft,
    patch, update, crearTipoUnidad, tiposActivos, candidatosBase, ayudaConversion,
  };
}
