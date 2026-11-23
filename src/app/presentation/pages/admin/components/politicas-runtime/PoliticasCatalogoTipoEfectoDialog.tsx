import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PoliticasCatalogoLista } from './PoliticasCatalogoLista';
import { PoliticasPipelinesLista } from './PoliticasPipelinesLista';
import { PoliticasMotorEventoLista } from './PoliticasMotorEventoLista';
import { PoliticasMotorEventoForm } from './PoliticasMotorEventoForm';
import { PoliticasPipelineDialog } from './PoliticasPipelineDialog';
import { PoliticasItemForm } from './PoliticasItemForm';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasCatalogoTipoEfectoDialog); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasCatalogoTipoEfectoDialog({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { cargarCatalogoPipeline, catalogoTipoEfectoOpen, setCatalogoTipoEfectoOpen, catalogoTipoEfectoTab, setCatalogoTipoEfectoTab, setMotorEventoSgDraft, itemDraft, setItemDraft, motorEventoDraft, setMotorEventoDraft, setPipelineDraft } = estado;
  return (
      <Dialog
        open={catalogoTipoEfectoOpen}
        onOpenChange={(open) => {
          setCatalogoTipoEfectoOpen(open);
          if (!open) {
            setItemDraft(null);
            setMotorEventoDraft(null);
            setMotorEventoSgDraft(null);
            setPipelineDraft(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{catalogoTipoEfectoTab === 'CODIGO' ? 'Parametrizar catálogo de bypass' : 'Catálogo tipos y efectos'}</DialogTitle>
            <DialogDescription>
              Administra tipos, efectos, comportamientos, motor eventos y referencias para las políticas runtime.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant={catalogoTipoEfectoTab === 'CODIGO' ? 'default' : 'outline'} onClick={() => { setCatalogoTipoEfectoTab('CODIGO'); setItemDraft(null); }}>Bypass</Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'TIPOS' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('TIPOS'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); }}
            >
              Tipos
            </Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'EFECTOS' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('EFECTOS'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); }}
            >
              Efectos
            </Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'COMPORTAMIENTO' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('COMPORTAMIENTO'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); }}
            >
              Comportamiento
            </Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'MOTOR_EVENTO' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('MOTOR_EVENTO'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); }}
            >
              Motor evento
            </Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'REFERENCIA' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('REFERENCIA'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); }}
            >
              Referencia
            </Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'PIPELINES' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('PIPELINES'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); void cargarCatalogoPipeline(); }}
            >
              Pipelines
            </Button>
            <Button
              type="button"
              size="sm"
              variant={catalogoTipoEfectoTab === 'SEMANTICA_MOTOR' ? 'default' : 'outline'}
              onClick={() => { setCatalogoTipoEfectoTab('SEMANTICA_MOTOR'); setItemDraft(null); setMotorEventoDraft(null); setMotorEventoSgDraft(null); }}
            >
              Semánticas
            </Button>
          </div>
          {catalogoTipoEfectoTab === 'PIPELINES'
            ? <PoliticasPipelinesLista estado={estado} />
            : catalogoTipoEfectoTab === 'MOTOR_EVENTO'
              ? (motorEventoDraft ? <PoliticasMotorEventoForm estado={estado} /> : <PoliticasMotorEventoLista estado={estado} />)
              : (catalogoTipoEfectoTab === 'CODIGO' || catalogoTipoEfectoTab === 'TIPOS' || catalogoTipoEfectoTab === 'EFECTOS' || catalogoTipoEfectoTab === 'REFERENCIA' || catalogoTipoEfectoTab === 'COMPORTAMIENTO' || catalogoTipoEfectoTab === 'SEMANTICA_MOTOR')
                ? (itemDraft ? <PoliticasItemForm estado={estado} /> : <PoliticasCatalogoLista estado={estado} />)
                : null}
          <PoliticasPipelineDialog estado={estado} />
        </DialogContent>
      </Dialog>
  );
}
