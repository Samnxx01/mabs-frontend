import { Radio, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'handleGuardarSync' | 'tenantSeleccionado' | 'dlgSync' | 'setDlgSync' | 'syncForm' | 'setSyncForm' | 'syncSaving'>;

/** Sección de Conexiones de BD por Tenant (TenantDbSyncDialogLegado); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbSyncDialogLegado({ handleGuardarSync, tenantSeleccionado, dlgSync, setDlgSync, syncForm, setSyncForm, syncSaving }: Props) {
  return (
      <Dialog open={false && dlgSync} onOpenChange={setDlgSync}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Radio className="w-5 h-5" />
              Configurar sincronización
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="rounded-md bg-muted px-3 py-2 text-xs">
              <p className="font-mono truncate">{tenantSeleccionado?.dbName}</p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="coleccion">Nombre de la colección <span className="text-destructive">*</span></Label>
              <Input
                id="coleccion"
                placeholder="Ej: Producto, emailPaleta, tipoAccesoTenant"
                value={syncForm.coleccion}
                onChange={e => setSyncForm(f => ({ ...f, coleccion: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                Nombre exacto del modelo Mongoose registrado en el backend.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Modo de sincronización</Label>
              <div className="flex gap-3">
                {(['full', 'incremental'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSyncForm(f => ({ ...f, modo: m }))}
                    className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors
                      ${syncForm.modo === m
                        ? 'border-primary bg-primary/10 font-semibold'
                        : 'border-border bg-background text-muted-foreground hover:border-primary/50'}`}
                  >
                    {m === 'full' ? 'Full (reemplaza todo)' : 'Incremental (upsert)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm">Auto-Sync (Change Stream)</Label>
                <p className="text-xs text-muted-foreground">
                  Replica cambios del master en tiempo real
                </p>
              </div>
              <Switch
                checked={syncForm.autoSync}
                onCheckedChange={v => setSyncForm(f => ({ ...f, autoSync: v }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDlgSync(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGuardarSync} disabled={syncSaving}>
              {syncSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Guardar sync
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
