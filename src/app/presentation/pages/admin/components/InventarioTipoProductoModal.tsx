import type { BackendTipoProducto } from '@/app/services/productosService';
import type { TipoProductoDraft } from '@/app/types/inventarioProductosPresentacion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
Dialog,
DialogContent,
DialogDescription,
DialogFooter,
DialogHeader,
DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pencil,Plus,Save,Trash2,X } from 'lucide-react';
import React from 'react';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TIPOS_PRODUCTO } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';
export type { TipoProductoDraft } from '@/app/types/inventarioProductosPresentacion';



type InventarioTipoProductoModalProps = {
  open: boolean;
  saving: boolean;
  tipos: BackendTipoProducto[];
  draft: TipoProductoDraft;
  editingId: string | null;
  onOpenChange: (open: boolean) => void;
  onDraftChange: (draft: TipoProductoDraft) => void;
  onEdit: (tipo: BackendTipoProducto) => void;
  onDelete: (tipo: BackendTipoProducto) => void;
  onCancelEdit: () => void;
  onSubmit: () => void;
};

const tipoId = (tipo: BackendTipoProducto): string =>
  String(tipo.iud || tipo._id || tipo.id || '');

export default function InventarioTipoProductoModal({
  open,
  saving,
  tipos,
  draft,
  editingId,
  onOpenChange,
  onDraftChange,
  onEdit,
  onDelete,
  onCancelEdit,
  onSubmit,
}: InventarioTipoProductoModalProps): React.ReactElement {
  const update = (field: keyof TipoProductoDraft, value: string): void => {
    onDraftChange({ ...draft, [field]: value });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tipos de producto</DialogTitle>
          <DialogDescription>
            Crea, modifica o desactiva los tipos disponibles para clasificar productos.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventariotipoproductomodal-1" tema="tipos de producto" bloques={AYUDA_TIPOS_PRODUCTO} />

        <div className="space-y-2">
          {tipos.length === 0 ? (
            <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
              No hay tipos parametrizados.
            </p>
          ) : tipos.map((tipo) => {
            const id = tipoId(tipo);
            const seleccionado = id === editingId;
            return (
              <div
                key={id || tipo.nombre}
                className={`flex items-center gap-2 rounded-lg border p-2 ${seleccionado ? 'border-primary bg-primary/5' : 'border-border'}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{tipo.nombre}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="outline">{tipo.afectaInventario === undefined ? 'Inventario sin configurar' : tipo.afectaInventario ? 'Afecta inventario' : 'Sin inventario'}</Badge>
                    {tipo.codigo && <Badge variant="outline">{tipo.codigo}</Badge>}
                    {tipo.base && <Badge variant="secondary">Base</Badge>}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Modificar tipo"
                  disabled={saving || !id}
                  onClick={() => onEdit(tipo)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title="Desactivar tipo"
                  disabled={saving || !id}
                  onClick={() => onDelete(tipo)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>

        <div className="grid gap-4 border-t pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{editingId ? 'Modificar tipo' : 'Crear nuevo tipo'}</p>
            {editingId && (
              <Button type="button" variant="ghost" size="sm" onClick={onCancelEdit} disabled={saving}>
                <X className="mr-1 h-3.5 w-3.5" /> Cancelar edición
              </Button>
            )}
          </div>
          <div className="space-y-2">
            <Label>Nombre *</Label>
            <Input
              value={draft.nombre}
              onChange={(e) => update('nombre', e.target.value)}
              placeholder="Ej: SERVICIO"
            />
          </div>
          <div className="space-y-2">
            <Label>Código</Label>
            <Input
              value={draft.codigo}
              onChange={(e) => update('codigo', e.target.value.toUpperCase())}
              placeholder="Se genera desde el nombre si lo dejas vacío"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tipo-afecta-inventario">Afecta inventario *</Label>
          <select id="tipo-afecta-inventario" className="w-full rounded-md border bg-background p-2"
            value={draft.afectaInventario === undefined ? '' : String(draft.afectaInventario)}
            onChange={(e) => onDraftChange({ ...draft, afectaInventario: e.target.value === '' ? undefined : e.target.value === 'true' })}>
            <option value="">Selecciona una opcion</option>
            <option value="true">Si, descuenta cantidades del inventario</option>
            <option value="false">No afecta inventario</option>
          </select>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cerrar
          </Button>
          <Button type="button" onClick={onSubmit} disabled={saving || !draft.nombre.trim() || draft.afectaInventario === undefined}>
            {editingId ? <Save className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear tipo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}