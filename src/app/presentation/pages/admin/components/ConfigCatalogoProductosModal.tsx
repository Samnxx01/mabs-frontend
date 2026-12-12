import React from 'react';
import { Settings2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useConfigCatalogoProductosModal } from './hooks/useConfigCatalogoProductosModal';
import ConfigCatalogoProductosPanel from './ConfigCatalogoProductosPanel';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
};

/**
 * Capas y carga:
 * - Lazy: import() desde GestionProductos, la primera vez que se abre.
 * - Componente → hooks/useConfigCatalogoProductosModal → app/hooks/useProductoCatalogoConfig → service (productosService#obtenerLimitesCatalogo y
 *   #actualizarLimitesCatalogo) → cliente HTTP (services/api).
 * - Peticiones: una lectura en cada apertura; escritura al guardar. Sin socket.
 */
export default function ConfigCatalogoProductosModal({
  open,
  onOpenChange,
  onSaved,
}: Props): React.ReactElement {
  const { config, patch, load, loading, saving, handleSave } = useConfigCatalogoProductosModal({ open, onOpenChange, onSaved });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(760px,calc(100vw-3rem))]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Configuración del catálogo
          </DialogTitle>
          <DialogDescription>
            Límites de texto y comportamiento del mini-carrito para productos de venta.
          </DialogDescription>
        </DialogHeader>
        <ConfigCatalogoProductosPanel
          compact
          value={config}
          onChange={patch}
          onSave={handleSave}
          onReload={load}
          loading={loading}
          saving={saving}
        />
      </DialogContent>
    </Dialog>
  );
}
