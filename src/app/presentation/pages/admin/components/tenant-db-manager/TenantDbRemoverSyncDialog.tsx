import { Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'confirmarRemoverSync' | 'dlgRemoverSync' | 'setDlgRemoverSync' | 'removerSyncTarget' | 'setRemoverSyncTarget' | 'removerSyncDropCollection' | 'setRemoverSyncDropCollection' | 'removerSyncLoading' | 'setRemoverSyncLoading'>;

/** Sección de Conexiones de BD por Tenant (TenantDbRemoverSyncDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbRemoverSyncDialog({ confirmarRemoverSync, dlgRemoverSync, setDlgRemoverSync, removerSyncTarget, setRemoverSyncTarget, removerSyncDropCollection, setRemoverSyncDropCollection, removerSyncLoading, setRemoverSyncLoading }: Props) {
  return (
      <Dialog
        open={dlgRemoverSync}
        onOpenChange={(open) => {
          setDlgRemoverSync(open);
          if (!open) {
            setRemoverSyncTarget(null);
            setRemoverSyncLoading(false);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Confirmar eliminación de sincronización
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="rounded-md bg-muted px-4 py-3 text-sm">
              <p className="font-medium">{removerSyncTarget?.coleccion || 'Colección'}</p>
              <p className="text-xs text-muted-foreground">
                La base del padre no se modifica. Solo se actualiza la parametrización en master y, si eliges la opción de abajo, los datos en la BD hija.
              </p>
            </div>

            <div className="flex items-start justify-between gap-4 rounded-md border px-4 py-3">
              <div className="space-y-1">
                <Label className="text-sm font-medium">Borrar en la BD hija los datos sincronizados de esta colección</Label>
                <p className="text-xs text-muted-foreground">
                  Activado por defecto: elimina la colección en el hijo (o vacía sus documentos si el usuario de BD no tiene permiso de drop). Si lo desactivas, solo se quita la sync guardada y los documentos copiados siguen en la BD hija.
                </p>
              </div>
              <Switch
                checked={removerSyncDropCollection}
                onCheckedChange={setRemoverSyncDropCollection}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDlgRemoverSync(false);
                setRemoverSyncTarget(null);
              }}
              disabled={removerSyncLoading}
            >
              Cancelar
            </Button>
            <Button onClick={confirmarRemoverSync} disabled={removerSyncLoading}>
              {removerSyncLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
