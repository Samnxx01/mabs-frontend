import React from 'react';
import { Loader2, Plus, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasMotorEventoForm); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasMotorEventoForm({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement | null {
  const { pipelineOpciones, normalizarPipelineMotorEvento, iniciarNuevoPipeline, guardarMotorEventoItem, motorEventoDraft, setMotorEventoDraft, guardandoItem } = estado;
    if (!motorEventoDraft) return null;
    return (
      <div className="space-y-3 rounded-md border border-primary/40 bg-muted/30 p-3">
        <p className="text-xs font-medium">
          {motorEventoDraft.esNuevo ? 'Nuevo' : 'Editar'} motor evento
        </p>
        <p className="text-[11px] text-muted-foreground">
          Nombre = código que guarda la política en <code>metadata.motorEvento</code>.
          Etiqueta = texto visible al parametrizar bypass.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-xs">Nombre</Label>
            <Input
              value={motorEventoDraft.nombre}
              disabled={!motorEventoDraft.esNuevo}
              placeholder="EJ: REFERIDOS"
              onChange={(e) => setMotorEventoDraft({ ...motorEventoDraft, nombre: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Etiqueta</Label>
            <Input
              value={motorEventoDraft.etiqueta}
              placeholder="Referidos y membresía"
              onChange={(e) => setMotorEventoDraft({ ...motorEventoDraft, etiqueta: e.target.value })}
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">Pipeline</Label>
              <Button type="button" size="sm" variant="outline" onClick={iniciarNuevoPipeline}>
                <Plus className="mr-1 h-3 w-3" />
                Nuevo pipeline
              </Button>
            </div>
            <Select
              value={motorEventoDraft.pipeline}
              onValueChange={(v) => setMotorEventoDraft({
                ...motorEventoDraft,
                pipeline: normalizarPipelineMotorEvento(v),
              })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pipelineOpciones.map((pipeline) => (
                  <SelectItem key={pipeline.nombre} value={pipeline.nombre}>{pipeline.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" disabled={guardandoItem} onClick={() => void guardarMotorEventoItem()}>
            {guardandoItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setMotorEventoDraft(null)}>
            Cancelar
          </Button>
        </div>
      </div>
    );
}
