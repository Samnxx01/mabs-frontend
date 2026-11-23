import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { politicaId } from '../../hooks/politicasRuntimePanelTipos';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasListadoAgrupado); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasListadoAgrupado({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { politicasAgrupadas, editarPolitica, eliminar } = estado;
  return (
      <div className="space-y-4">
        {politicasAgrupadas.map(([grupo, items]) => (
          <Card key={grupo}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{grupo}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {items.map((p) => (
                <div key={`${p.codigo}-${politicaId(p) || 'global'}`} className="rounded-md border border-border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium">{p.codigo}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{p.efecto}</Badge>
                      <Button type="button" size="sm" variant="outline" onClick={() => editarPolitica(p)}>
                        <Pencil className="mr-1 h-3 w-3" />
                        Editar
                      </Button>
                      <Button type="button" size="sm" variant="destructive" onClick={() => void eliminar(p)}>
                        <Trash2 className="mr-1 h-3 w-3" />
                        Eliminar
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Roles: {(p.condiciones?.roles ?? []).join(', ') || '—'} · prioridad {p.prioridad ?? 0}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
  );
}
