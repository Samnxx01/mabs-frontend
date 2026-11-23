import React from 'react';
import { Loader2, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { type CatalogoMotorEventoSgItem } from '@/app/services/catalogoSegmentadoService';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasPipelinesLista); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasPipelinesLista({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { iniciarNuevoPipeline, iniciarEditarPipeline, eliminarPipelineItem, iniciarNuevoMotorEventoSg, editarMotorEventoSg, guardarMotorEventoSgItem, eliminarMotorEventoSgItem, SEMANTICAS, catalogoMotorEventosSg, catalogoPipelineItems, motorEventoSgDraft, setMotorEventoSgDraft, guardandoItem } = estado;
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-muted-foreground">
          Coleccion <code className="rounded bg-muted px-1 text-xs">catologoPipeline</code> - opciones visibles para el selector de pipeline en motor evento.
        </p>
        <div className="flex justify-end">
          <Button type="button" size="sm" variant="outline" onClick={iniciarNuevoPipeline}>
            <Plus className="mr-1 h-3 w-3" />
            Nuevo pipeline
          </Button>
        </div>
        <ScrollArea className="h-64 rounded border p-2">
          <div className="space-y-2">
            {catalogoPipelineItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin registros. Crea el primero con Nuevo pipeline.</p>
            ) : null}
            {catalogoPipelineItems.map((item) => (
              <div key={item.nombre} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">{item.nombre}</Badge>
                    <span className="text-muted-foreground">{item.label}</span>
                    {item.referencia ? <Badge variant="secondary">{item.referencia}</Badge> : null}
                    {item.activo === false ? <Badge variant="secondary">inactivo</Badge> : null}
                    {Number.isFinite(Number(item.orden)) ? <Badge variant="secondary">orden {item.orden}</Badge> : null}
                  </div>
                  {item.descripcion ? (
                    <p className="mt-1 text-muted-foreground">{item.descripcion}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  <Button type="button" size="sm" variant="outline" onClick={() => iniciarEditarPipeline(item)}>
                    <Pencil className="mr-1 h-3 w-3" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={guardandoItem}
                    onClick={() => void eliminarPipelineItem(item.nombre)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    );

    const grupos = Array.from(
      catalogoMotorEventosSg.reduce((map, item) => {
        const key = item.pipeline || 'SIN_PIPELINE';
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(item);
        return map;
      }, new Map<string, CatalogoMotorEventoSgItem[]>()),
    );
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-muted-foreground">
          Colección <code className="rounded bg-muted px-1 text-xs">catalogomotoreventos</code> · pipelines y motores de evento creados.
        </p>
        {motorEventoSgDraft ? (
          <div className="space-y-3 rounded-md border border-primary/40 bg-muted/30 p-3">
            <p className="text-xs font-medium">{motorEventoSgDraft.esNuevo ? 'Nuevo' : 'Editar'} motor evento</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Código *</Label>
                <Input
                  value={motorEventoSgDraft.codigo}
                  disabled={!motorEventoSgDraft.esNuevo}
                  placeholder="EJ: REFERIDOS"
                  onChange={(e) => setMotorEventoSgDraft({ ...motorEventoSgDraft, codigo: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Etiqueta</Label>
                <Input
                  value={motorEventoSgDraft.label ?? ''}
                  placeholder="Referidos y membresía"
                  onChange={(e) => setMotorEventoSgDraft({ ...motorEventoSgDraft, label: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Pipeline</Label>
                <Input
                  value={motorEventoSgDraft.pipeline ?? ''}
                  placeholder="EJ: PIPELINE_A"
                  onChange={(e) => setMotorEventoSgDraft({ ...motorEventoSgDraft, pipeline: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Semántica</Label>
                <Select
                  value={motorEventoSgDraft.semantica ?? 'NEUTRO'}
                  onValueChange={(v) => setMotorEventoSgDraft({ ...motorEventoSgDraft, semantica: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEMANTICAS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Descripción</Label>
                <Input
                  value={motorEventoSgDraft.descripcion ?? ''}
                  placeholder="Para qué sirve este motor"
                  onChange={(e) => setMotorEventoSgDraft({ ...motorEventoSgDraft, descripcion: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={guardandoItem} onClick={() => void guardarMotorEventoSgItem()}>
                {guardandoItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Guardar
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setMotorEventoSgDraft(null)}>Cancelar</Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button type="button" size="sm" variant="outline" onClick={iniciarNuevoMotorEventoSg}>
              <Plus className="mr-1 h-3 w-3" />
              Nuevo motor evento
            </Button>
          </div>
        )}
        <ScrollArea className="h-64 rounded border p-2">
          <div className="space-y-4">
            {grupos.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin registros. Crea el primero con «Nuevo motor evento».</p>
            ) : null}
            {grupos.map(([pipeline, items]) => (
              <div key={pipeline} className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">{pipeline}</p>
                {items.map((item) => (
                  <div key={item.codigo} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">{item.codigo}</Badge>
                        {item.semantica ? <Badge variant="secondary">{item.semantica}</Badge> : null}
                        {!item.activo ? <Badge variant="secondary">inactivo</Badge> : null}
                        {item.protegido ? <Badge variant="secondary">sistema</Badge> : null}
                      </div>
                      {item.label || item.descripcion ? (
                        <p className="mt-1 text-muted-foreground">{item.label}{item.descripcion ? ` · ${item.descripcion}` : ''}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button type="button" size="sm" variant="outline" onClick={() => editarMotorEventoSg(item)}>
                        <Pencil className="mr-1 h-3 w-3" />Editar
                      </Button>
                      <Button
                        type="button" size="sm" variant="destructive"
                        disabled={item.protegido || guardandoItem}
                        onClick={() => void eliminarMotorEventoSgItem(item.codigo)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    );
}
