import { useEffect } from 'react';
import { toast } from 'react-toastify';
import { useProductoCatalogoConfig } from '@/app/hooks/useProductoCatalogoConfig';

type Params = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
};

/** Carga la parametrización del catálogo en cada apertura y la guarda cerrando el diálogo. */
export function useConfigCatalogoProductosModal({ open, onOpenChange, onSaved }: Params) {
  const {
    config,
    patch,
    load,
    save,
    loading,
    saving,
  } = useProductoCatalogoConfig({ autoLoad: false });

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const handleSave = async (): Promise<void> => {
    try {
      await save();
      toast.success('Parametrización del catálogo guardada.');
      onSaved?.();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    }
  };

  return { config, patch, load, loading, saving, handleSave };
}
