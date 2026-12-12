import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw } from 'lucide-react';
import { separarCatalogoPorDefecto } from '@/app/services/gobernanza/formulario/vistaPermisos';

/** Aviso y tipos de comprador existentes al crear el catálogo corporativo. */
export function GobernanzaCamposCatalogoCorporativo({ contexto, endpoint }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint'>) {
  const { catalogItems, catalogItemsLoaded, catalogSeedRunning, handleCatalogSeedDefaults } = contexto;
  if (endpoint.id !== 'corp-crear-catalogo') return null;
  const { porDefecto, propios } = separarCatalogoPorDefecto(catalogItems);
  return (
    <div className="rounded-md border border-success/20 bg-success/10 p-3 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="text-success-foreground font-medium">
          CLIENTE y EMPLEADO se crean automáticamente al guardar si aún no existen.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={catalogSeedRunning}
          onClick={() => void handleCatalogSeedDefaults()}
          className="shrink-0 text-xs"
        >
          {catalogSeedRunning ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />}
          Inicializar defaults
        </Button>
      </div>
      {catalogItemsLoaded && catalogItems.length > 0 && (
        <div className="space-y-1">
          {porDefecto.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {porDefecto.map((c) => (
                <span key={c.iud} className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-muted-foreground font-mono">
                  🔒 {c.tipo_comprador} <span className="text-muted-foreground/90">({c.sigla})</span>
                </span>
              ))}
            </div>
          )}
          {propios.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {propios.map((c) => (
                <span key={c.iud} className="inline-flex items-center gap-1 rounded bg-card border border-border px-2 py-0.5 text-foreground font-mono">
                  {c.tipo_comprador} <span className="text-muted-foreground/90">({c.sigla})</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>

  );
}
