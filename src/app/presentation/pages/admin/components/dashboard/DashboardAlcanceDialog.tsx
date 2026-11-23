import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { ALCANCE_MULTINIVEL_LABEL, ALCANCE_MULTINIVEL_HINT } from '../../hooks/dashboardTipos';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardAlcanceDialog); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardAlcanceDialog({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { activeTenantLabel, saveAlcanceMultinivel, alcanceMultinivel, alcanceDialogOpen, setAlcanceDialogOpen, alcanceDraft, setAlcanceDraft, savingAlcance } = ctx;
  return (
      <Dialog open={alcanceDialogOpen} onOpenChange={(open) => { if (!savingAlcance) setAlcanceDialogOpen(open); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alcance de {activeTenantLabel ?? 'este TenantGlobal'}</DialogTitle>
            <DialogDescription>Qué puede hacer este TenantGlobal sobre las generaciones y porcentajes de comision.</DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2">
            {(['VER', 'EDITAR', 'TOTAL'] as const).map((valor) => (
              <label key={valor} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm">
                <input type="radio" name="alcance-multinivel" className="mt-1"
                  checked={alcanceDraft === valor} onChange={() => setAlcanceDraft(valor)} />
                <span>
                  {ALCANCE_MULTINIVEL_LABEL[valor]}
                  <span className="block text-[11px] text-muted-foreground">{ALCANCE_MULTINIVEL_HINT[valor]}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAlcanceDialogOpen(false)} disabled={savingAlcance}>Cancelar</Button>
            <Button onClick={() => void saveAlcanceMultinivel()} disabled={savingAlcance || alcanceDraft === alcanceMultinivel}>
              {savingAlcance && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
