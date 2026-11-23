import React from 'react';
import ImportarPoliticasJsonDialog from './components/ImportarPoliticasJsonDialog';
import { BookOpen, Loader2, Pencil, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePoliticasRuntimePanel } from './hooks/usePoliticasRuntimePanel';
import { PoliticasCatalogosDialog } from './components/politicas-runtime/PoliticasCatalogosDialog';
import { PoliticasPoliticaDialog } from './components/politicas-runtime/PoliticasPoliticaDialog';
import { PoliticasAlcanceDialog } from './components/politicas-runtime/PoliticasAlcanceDialog';
import { PoliticasCatalogoTipoEfectoDialog } from './components/politicas-runtime/PoliticasCatalogoTipoEfectoDialog';
import { PoliticasListadoAgrupado } from './components/politicas-runtime/PoliticasListadoAgrupado';
import { PoliticasRuntimePanelProps } from './hooks/politicasRuntimePanelTipos';

export function PoliticasRuntimePanel({ className }: PoliticasRuntimePanelProps): React.ReactElement {
  const estado = usePoliticasRuntimePanel();
  const {
    cargar,
    abrirCatalogoTipoEfecto,
    iniciarNuevaPolitica,
    loading,
    setCatalogosOpen,
    setFormOpen,
  } = estado;













  return (
    <div className={cn('space-y-6', className)} data-panel="politicas-runtime">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Motor de políticas runtime</h2>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Parametriza políticas por dominio y scope tenant (SA / TG / TC) del JWT.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ImportarPoliticasJsonDialog onImported={() => void cargar()} />
          <Button type="button" variant="outline" size="sm" onClick={() => setCatalogosOpen(true)}>
            <BookOpen className="mr-2 h-4 w-4" />
            Catálogos
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => abrirCatalogoTipoEfecto('TIPOS')}>
            <Pencil className="mr-2 h-4 w-4" />
            Tipos y efectos
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              iniciarNuevaPolitica();
              setFormOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nueva
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => void cargar()}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Actualizar
          </Button>
        </div>
      </div>

      <PoliticasCatalogosDialog estado={estado} />

      <PoliticasPoliticaDialog estado={estado} />

      <PoliticasAlcanceDialog estado={estado} />

      <PoliticasCatalogoTipoEfectoDialog estado={estado} />

      <PoliticasListadoAgrupado estado={estado} />
    </div>
  );

}

export default function PoliticasRuntimePanelPage(): React.ReactElement {
  return (
    <div className="min-h-screen bg-muted/40 p-4 md:p-6">
      <div className="mx-auto max-w-6xl">
        <PoliticasRuntimePanel />
      </div>
    </div>
  );
}
