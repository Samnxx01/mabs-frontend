import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Sección de catálogo base del tenant (CatalogoReintentosDialog); solo pinta con el ctx que le entrega `useParametrizacionCatologTenant`. */
export function CatalogoReintentosDialog({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const { canManageGlobalNvlState, currentRetryCount, applyRetryModalToParent, retryModalOpen, setRetryModalOpen, retryModalValue, setRetryModalValue, retryModalLoading, retryModalSaving } = ctx;
  return (
      <Dialog open={retryModalOpen} onOpenChange={setRetryModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Parametrizar reintentos</DialogTitle>
            <DialogDescription>
              Visible solo para el scope `tenantSuperAdmin`. Esta configuracion se guarda en el `counter` de `generacionglobalnvlrolesconfigs` y gobierna los reintentos reales del backend.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">
              Valor activo en backend: <span className="font-semibold text-foreground">{currentRetryCount}</span>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="retry-count-param">Cantidad de reintentos</Label>
              <Input
                id="retry-count-param"
                type="number"
                min={1}
                max={10}
                value={retryModalValue}
                onChange={(e) => setRetryModalValue(e.target.value)}
                disabled={retryModalLoading || retryModalSaving}
              />
              <p className="text-xs text-muted-foreground">
                Si no lo parametrizas, el backend usa el valor por defecto. La relacion queda sobre el ultimo registro del counter.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRetryModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void applyRetryModalToParent(ctx.selectedEndpoint.id)}
              disabled={!canManageGlobalNvlState || retryModalLoading || retryModalSaving}
            >
              {retryModalSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {retryModalSaving ? 'Guardando...' : 'Aplicar reintentos'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
