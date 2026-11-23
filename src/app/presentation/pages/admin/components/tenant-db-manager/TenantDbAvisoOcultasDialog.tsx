import { EyeOff, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'iniciarSyncMasivo' | 'avisoSyncOcultas' | 'setAvisoSyncOcultas'>;

/** Sección de Conexiones de BD por Tenant (TenantDbAvisoOcultasDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbAvisoOcultasDialog({ iniciarSyncMasivo, avisoSyncOcultas, setAvisoSyncOcultas }: Props) {
  return (
      <Dialog open={avisoSyncOcultas !== null} onOpenChange={(open) => { if (!open) setAvisoSyncOcultas(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <EyeOff className="h-5 w-5 text-amber-500" /> Hay colecciones fuera del filtro
            </DialogTitle>
          </DialogHeader>
          {avisoSyncOcultas && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                Estás filtrando por{' '}
                <Badge variant="secondary" className="gap-1 align-middle"><Filter className="h-3 w-3" />{avisoSyncOcultas.filtro}</Badge>
                {' '}y hay selecciones que no se ven en la lista.
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-border bg-muted/30 p-2">
                  <p className="text-lg font-semibold text-foreground">{avisoSyncOcultas.visibles.length + avisoSyncOcultas.ocultas.length}</p>
                  <p className="text-xs text-muted-foreground">Seleccionadas</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-2">
                  <p className="text-lg font-semibold text-foreground">{avisoSyncOcultas.visibles.length}</p>
                  <p className="text-xs text-muted-foreground">Visibles</p>
                </div>
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2">
                  <p className="text-lg font-semibold text-foreground">{avisoSyncOcultas.ocultas.length}</p>
                  <p className="text-xs text-muted-foreground">Ocultas</p>
                </div>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-foreground">Colecciones ocultas que también se sincronizarían:</p>
                <ul className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border bg-muted/20 p-2">
                  {avisoSyncOcultas.ocultas.map((nombre) => (
                    <li key={nombre} className="font-mono text-xs text-muted-foreground">{nombre}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setAvisoSyncOcultas(null)}>Cancelar</Button>
            {avisoSyncOcultas && avisoSyncOcultas.visibles.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => void iniciarSyncMasivo({ coleccionesElegidas: new Set(avisoSyncOcultas.visibles), confirmado: true })}
              >
                Solo las visibles ({avisoSyncOcultas.visibles.length})
              </Button>
            )}
            <Button onClick={() => void iniciarSyncMasivo({ confirmado: true })}>
              Sincronizar las {avisoSyncOcultas ? avisoSyncOcultas.visibles.length + avisoSyncOcultas.ocultas.length : 0}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
