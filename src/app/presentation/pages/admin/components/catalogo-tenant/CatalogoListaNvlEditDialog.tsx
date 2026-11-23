import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Sección de catálogo base del tenant (CatalogoListaNvlEditDialog); solo pinta con el ctx que le entrega `useParametrizacionCatologTenant`. */
export function CatalogoListaNvlEditDialog({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const { formatKeyFromText, handleSaveNvlListEdit, nvlListEditOpen, setNvlListEditOpen, nvlListEditSaving, nvlListEditState, setNvlListEditState } = ctx;
  return (
      <Dialog open={nvlListEditOpen} onOpenChange={setNvlListEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Actualizar nivel global</DialogTitle>
            <DialogDescription>
              Edita el catalogo base del NVL global. La secuencia y el acceso libre siguen viviendo en la parametrizacion hija.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Nivel</Label>
              <Input value={nvlListEditState.nvl} disabled />
            </div>
            <div className="grid gap-1.5">
              <Label>Clave interna</Label>
              <Input
                value={nvlListEditState.generation_tenant}
                onChange={(e) => setNvlListEditState((prev) => ({ ...prev, generation_tenant: formatKeyFromText(e.target.value) }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Nombre visible</Label>
              <Input
                value={nvlListEditState.nombre}
                onChange={(e) => setNvlListEditState((prev) => ({ ...prev, nombre: e.target.value.toUpperCase() }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Descripcion</Label>
              <Input
                value={nvlListEditState.descripcion}
                onChange={(e) => setNvlListEditState((prev) => ({ ...prev, descripcion: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setNvlListEditOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void handleSaveNvlListEdit()} disabled={nvlListEditSaving}>
              {nvlListEditSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {nvlListEditSaving ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
