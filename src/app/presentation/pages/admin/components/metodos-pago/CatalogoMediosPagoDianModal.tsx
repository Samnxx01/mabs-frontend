import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCatalogoMediosPagoDianModal } from '../hooks/useCatalogoMediosPagoDianModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_CATALOGO_MEDIOS_DIAN } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onActualizado?: () => void;
};

export default function CatalogoMediosPagoDianModal({
  open,
  onOpenChange,
  onActualizado,
}: Props): React.ReactElement {
  const {
    items,
    draft,
    setDraft,
    loading,
    saving,
    editandoCodigo,
    editar,
    cancelarEdicion,
    guardar,
    eliminar,
    cambiarEstado,
  } = useCatalogoMediosPagoDianModal({ open, onActualizado });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[min(96vw,56rem)] max-w-none overflow-y-auto text-foreground">
        <DialogHeader>
          <DialogTitle>Catálogo DIAN — medios de pago</DialogTitle>
          <DialogDescription>
            Parametrice los códigos de la Lista 15A enviados como PaymentMeansCode en la factura electrónica.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-catalogo-medios-dian" tema="catálogo DIAN de medios de pago" bloques={AYUDA_CATALOGO_MEDIOS_DIAN} />

        <div className="space-y-4">
          <div className="max-h-72 overflow-auto rounded-md border bg-background text-foreground">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Activo</TableHead>
                  <TableHead>Auditoría</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map(item => (
                  <TableRow key={item.codigo}>
                    <TableCell className="font-medium">{item.codigo}</TableCell>
                    <TableCell>{item.nombre}</TableCell>
                    <TableCell>{item.descripcion || '—'}</TableCell>
                    <TableCell>
                      <Switch
                        checked={item.estado !== false}
                        onCheckedChange={() => void cambiarEstado(item)}
                        disabled={saving}
                      />
                    </TableCell>
                    <TableCell className="max-w-48 text-xs text-foreground">
                      {item.auditoriaResumen ? <>{item.auditoriaResumen.ultimaAccion}<br />{item.auditoriaResumen.usuarioCorreo || item.auditoriaResumen.usuarioId?.correo || item.auditoriaResumen.usuarioId?.email || 'Usuario autenticado'}<br />{item.auditoriaResumen.fecha ? new Date(item.auditoriaResumen.fecha).toLocaleString('es-CO') : ''}</> : 'Registro anterior a auditoría'}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" onClick={() => editar(item)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" disabled={item.estado === false} onClick={() => void eliminar(item)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                      No hay medios de pago DIAN parametrizados.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="grid gap-3 rounded-md border p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Código Lista 15A</Label>
              <Input
                value={draft.codigo}
                onChange={event => setDraft(previous => ({ ...previous, codigo: event.target.value }))}
                placeholder="Ej: 10"
                disabled={Boolean(editandoCodigo)}
              />
            </div>
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={draft.nombre}
                onChange={event => setDraft(previous => ({ ...previous, nombre: event.target.value }))}
                placeholder="Ej: Efectivo"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Descripción</Label>
              <Input
                value={draft.descripcion}
                onChange={event => setDraft(previous => ({ ...previous, descripcion: event.target.value }))}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
          {editandoCodigo && <Button variant="ghost" onClick={cancelarEdicion}>Cancelar edición</Button>}
          <Button onClick={() => void guardar()} disabled={saving || loading}>
            <Plus className="mr-2 h-4 w-4" /> Registrar código
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
