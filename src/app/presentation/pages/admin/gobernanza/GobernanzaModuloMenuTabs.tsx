import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Loader2 } from 'lucide-react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { GobernanzaMenuTabItem } from './gobernanzaModuloMenuUi';

export type GobernanzaModuloMenuTabsProps = {
  tabs: GobernanzaMenuTabItem[];
  activeActionId: string;
  onActionChange: (actionId: string) => void;
  loading?: boolean;
  className?: string;
};

/**
 * Barra de pestañas — misma API y estilos que InventarioMenuTabs.
 */
export function GobernanzaModuloMenuTabs({
  tabs,
  activeActionId,
  onActionChange,
  loading,
  className,
}: GobernanzaModuloMenuTabsProps): React.ReactElement | null {
  if (loading && !tabs.length) {
    return (
      <Precarga variante="seccion" mensaje="Cargando menú parametrizado" />
    );
  }

  if (!tabs.length) return null;

  return (
    <div className={cn('space-y-2', className)}>
      {loading ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Actualizando menú…
        </p>
      ) : null}
      <TabsList className="justify-start">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            disabled={tab.disabled || loading}
            aria-current={activeActionId === tab.value ? 'page' : undefined}
            title={tab.disabled ? 'No disponible con tu sesión actual' : tab.label}
            onClick={() => onActionChange(tab.value)}
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  );
}
