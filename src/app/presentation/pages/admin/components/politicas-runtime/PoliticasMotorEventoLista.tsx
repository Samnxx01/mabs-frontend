import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasMotorEventoLista); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasMotorEventoLista({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { pipelineOpciones, motorEventosPorPipeline, iniciarNuevoMotorEvento, editarMotorEvento, eliminarMotorEventoItem, guardandoItem } = estado;
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-muted-foreground">
        Colección <code className="rounded bg-muted px-1 text-xs">politicabypassalcances</code> · identifica
        funcionalidades por pipeline configurado.
      </p>
      <div className="flex justify-end">
        <Button type="button" size="sm" variant="outline" onClick={iniciarNuevoMotorEvento}>
          <Plus className="mr-1 h-3 w-3" />
          Nuevo motor evento
        </Button>
      </div>
      <ScrollArea className="h-64 rounded border p-2">
        <div className="space-y-4">
          {pipelineOpciones.map((pipeline) => (
            <div key={pipeline.nombre} className="space-y-2">
              <p className="text-xs font-medium">{pipeline.label}</p>
              {(motorEventosPorPipeline.get(pipeline.nombre) ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">Sin registros en este pipeline.</p>
              ) : (
                (motorEventosPorPipeline.get(pipeline.nombre) ?? []).map((item) => (
                  <div
                    key={item.nombre || item.alcance}
                    className="flex items-center justify-between gap-2 rounded border p-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{item.nombre || item.alcance}</Badge>
                        <span className="text-muted-foreground">{item.etiqueta || item.label}</span>
                      </div>
                      {item.descripcion ? (
                        <p className="mt-1 text-muted-foreground">{item.descripcion}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button type="button" size="sm" variant="outline" onClick={() => editarMotorEvento(item)}>
                        <Pencil className="mr-1 h-3 w-3" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={guardandoItem}
                        onClick={() => void eliminarMotorEventoItem(item.nombre || item.alcance)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
