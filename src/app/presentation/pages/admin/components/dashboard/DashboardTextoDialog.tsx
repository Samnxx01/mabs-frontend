import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_DASHBOARD_TEXT_CONFIG } from '../../hooks/dashboardTipos';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardTextoDialog); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardTextoDialog({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { guardarTextoDashboard, textoDashboardDraft, setTextoDashboardDraft, textoDashboardOpen, setTextoDashboardOpen } = ctx;
  return (
      <Dialog open={textoDashboardOpen} onOpenChange={setTextoDashboardOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Texto del dashboard</DialogTitle>
            <DialogDescription>
              Parametriza el titulo y la descripcion principal que se muestran en Dashboard Admin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Titulo</Label>
              <Input
                value={textoDashboardDraft.titulo}
                onChange={(event) => setTextoDashboardDraft((prev) => ({ ...prev, titulo: event.target.value }))}
                placeholder={DEFAULT_DASHBOARD_TEXT_CONFIG.titulo}
              />
            </div>
            <div className="space-y-2">
              <Label>Descripcion</Label>
              <Input
                value={textoDashboardDraft.descripcion}
                onChange={(event) => setTextoDashboardDraft((prev) => ({ ...prev, descripcion: event.target.value }))}
                placeholder={DEFAULT_DASHBOARD_TEXT_CONFIG.descripcion}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTextoDashboardOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={guardarTextoDashboard}>
              Guardar texto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
