import React from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasPipelineDialog); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasPipelineDialog({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { catalogoReferenciasBD, seleccionarReferenciaPipeline, guardarPipelineItem, pipelineDraft, setPipelineDraft, guardandoItem } = estado;
  return (
    <Dialog open={Boolean(pipelineDraft)} onOpenChange={(open) => { if (!open) setPipelineDraft(null); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{pipelineDraft?.esNuevo ? 'Nuevo pipeline' : 'Editar pipeline'}</DialogTitle>
          <DialogDescription>
            {pipelineDraft?.esNuevo
              ? 'Crea la opción visible en el selector de pipeline para motor evento.'
              : 'Edita los datos del pipeline seleccionado.'}
          </DialogDescription>
        </DialogHeader>
        {pipelineDraft ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input
                value={pipelineDraft.nombre}
                disabled={!pipelineDraft.esNuevo}
                placeholder="EJ: PIPELINE_JERARQUIA"
                onChange={(e) => setPipelineDraft({ ...pipelineDraft, nombre: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Referencia</Label>
              <Select
                value={pipelineDraft.referencia || undefined}
                onValueChange={seleccionarReferenciaPipeline}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una referencia" />
                </SelectTrigger>
                <SelectContent>
                  {catalogoReferenciasBD.filter((item) => item.activo !== false).length === 0 ? (
                    <SelectItem value="__sin_referencias_pipeline__" disabled>
                      Sin referencias creadas
                    </SelectItem>
                  ) : null}
                  {catalogoReferenciasBD.filter((item) => item.activo !== false).map((item) => (
                    <SelectItem key={item.valor} value={item.valor}>
                      {item.label || item.valor}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Etiqueta del select</Label>
              <Input
                value={pipelineDraft.label}
                placeholder="Se completa desde la referencia"
                onChange={(e) => setPipelineDraft({ ...pipelineDraft, label: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Descripción</Label>
              <Input
                value={pipelineDraft.descripcion}
                placeholder="Uso del pipeline"
                onChange={(e) => setPipelineDraft({ ...pipelineDraft, descripcion: e.target.value })}
              />
            </div>
            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={guardandoItem} onClick={() => void guardarPipelineItem()}>
                {guardandoItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Guardar
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setPipelineDraft(null)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
