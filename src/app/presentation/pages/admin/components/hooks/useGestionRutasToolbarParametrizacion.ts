// Borrador del diálogo "Parametrizar toolbar": preset, acciones visibles y aplicación.
import { useMemo, useState } from 'react';
import type { ActionId, UiActionDef } from '@/app/presentation/actions';
import { mismosIdsAccion, normalizarIdsAccion } from '@/app/utils/idsAccionToolbar';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

export type GestionRutasToolbarMode = 'all' | 'consulta' | 'parametrizacion' | 'crear' | 'personalizado';

export type GestionRutasToolbarDraft = {
  mode: GestionRutasToolbarMode;
  actionIds: ActionId[] | undefined;
};

export type GestionRutasToolbarPreset = {
  mode: GestionRutasToolbarMode;
  label: string;
  ids: ActionId[] | undefined;
};

export type GestionRutasToolbarParametrizacionProps<TContext> = {
  catalog: readonly UiActionDef<TContext>[];
  value?: GestionRutasToolbarDraft | null;
  tenantValue?: GestionRutasToolbarDraft | null;
  presets: GestionRutasToolbarPreset[];
  onChange: (draft: GestionRutasToolbarDraft) => void;
};

/**
 * @param props Catálogo de acciones, valor actual, valor del tenant, presets y destino de los cambios.
 * @returns Estado del diálogo y acciones para abrir, elegir preset, marcar acciones, restaurar y aplicar.
 */
export function useGestionRutasToolbarParametrizacion<TContext>({
  catalog = [],
  value,
  tenantValue,
  presets = [],
  onChange,
}: GestionRutasToolbarParametrizacionProps<TContext>) {
  const fallbackDraft = useMemo<GestionRutasToolbarDraft>(
    () => ({
      mode: 'all',
      actionIds: undefined,
    }),
    [],
  );
  const safeValue = value ?? fallbackDraft;
  const safeTenantValue = tenantValue ?? safeValue;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<GestionRutasToolbarDraft>(safeValue);

  // Con el diálogo cerrado el borrador sigue al valor vigente.
  useAjustarAlCambiar([open, safeValue], () => { if (!open) setDraft(safeValue); }, { incluirMontaje: true });

  const normalizedDraftIds = useMemo(
    () => normalizarIdsAccion(draft?.actionIds) ?? catalog.map((action) => action.id),
    [catalog, draft?.actionIds],
  );
  const selectedIds = useMemo(() => new Set(normalizedDraftIds), [normalizedDraftIds]);
  const currentLabel = presets.find((preset) => preset.mode === safeValue.mode)?.label ?? 'Personalizado';

  const openModal = (): void => {
    setDraft(safeValue);
    setOpen(true);
  };

  const setPreset = (mode: GestionRutasToolbarMode): void => {
    const preset = presets.find((item) => item.mode === mode);
    if (!preset) return;
    setDraft({ mode: preset.mode, actionIds: normalizarIdsAccion(preset.ids) });
  };

  const toggleAction = (id: ActionId, checked: boolean): void => {
    const current = normalizarIdsAccion(draft.actionIds) ?? catalog.map((action) => action.id);
    const next = checked
      ? Array.from(new Set([...current, id]))
      : current.filter((item) => item !== id);
    setDraft({ mode: 'personalizado', actionIds: next });
  };

  const restoreTenant = (): void => {
    setDraft(safeTenantValue);
  };

  const applyDraft = (): void => {
    const presetMatch = presets.find((preset) => mismosIdsAccion(preset.ids, draft.actionIds));
    onChange({
      mode: presetMatch?.mode ?? draft.mode,
      actionIds: normalizarIdsAccion(draft.actionIds),
    });
    setOpen(false);
  };

  return { open, setOpen, draft, selectedIds, currentLabel, openModal, setPreset, toggleAction, restoreTenant, applyDraft };
}
