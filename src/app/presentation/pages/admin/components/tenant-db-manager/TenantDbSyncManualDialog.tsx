import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'syncDataForm' | 'setSyncDataForm' | 'dlgSyncManual' | 'setDlgSyncManual'>;

/** Sección de Conexiones de BD por Tenant (TenantDbSyncManualDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbSyncManualDialog({ syncDataForm, setSyncDataForm, dlgSyncManual, setDlgSyncManual }: Props) {
  return (
      <Dialog open={dlgSyncManual} onOpenChange={setDlgSyncManual}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Filtro manual JSON</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label htmlFor="sync-data-filtro-manual">JSON de insercion / filtro</Label>
              <textarea
                id="sync-data-filtro-manual"
                className="flex min-h-[220px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                placeholder='Ej: { "estado": true }'
                value={syncDataForm.filtroTexto}
                onChange={(e) => setSyncDataForm((prev) => ({ ...prev, filtroTexto: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                Usa este modal solo cuando necesites definir manualmente el JSON para filtrar o acotar la sincronizacion.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDlgSyncManual(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
