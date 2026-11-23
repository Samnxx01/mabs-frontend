import { Button } from '@/components/ui/button';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Edit, Trash2 } from 'lucide-react';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'resetAccessTypeForm' | 'handleSubmitAccessType' | 'handleEditAccessType' | 'handleDeactivateAccessType' | 'accessTypes' | 'isAccessTypeModalOpen' | 'setIsAccessTypeModalOpen' | 'accessTypeSubmitting' | 'editingAccessTypeId' | 'accessTypeForm' | 'setAccessTypeForm'>;

/** Sección de la pantalla Gestión de Rutas (TiposAccesoDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function TiposAccesoDialog({ resetAccessTypeForm, handleSubmitAccessType, handleEditAccessType, handleDeactivateAccessType, accessTypes, isAccessTypeModalOpen, setIsAccessTypeModalOpen, accessTypeSubmitting, editingAccessTypeId, accessTypeForm, setAccessTypeForm }: Props) {
  return (
    <Dialog
      open={isAccessTypeModalOpen}
      onOpenChange={(open) => {
        setIsAccessTypeModalOpen(open);
        if (!open) resetAccessTypeForm();
      }}
    >
      <DialogContent className="sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>Parametrizacion de Tipos de Acceso</DialogTitle>
          <DialogDescription>
            Crea, modifica y desactiva los tipos de acceso disponibles para rutas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmitAccessType(e)} className="grid gap-3 py-2">
            <div className="space-y-2">
            <Label>Tipo de acceso</Label>
            <Input
              value={accessTypeForm.accessType}
              onChange={(e) => setAccessTypeForm((prev) => ({ ...prev, accessType: e.target.value }))}
              placeholder="PUBLIC o PRIVATE"
            />
          </div>
          <div className="space-y-2">
            <Label>Layout</Label>
            <Input
              value={accessTypeForm.layout}
              onChange={(e) => setAccessTypeForm((prev) => ({ ...prev, layout: e.target.value.toUpperCase() }))}
              placeholder="Ej: AUTHLAYOUT"
              required
            />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
            {editingAccessTypeId ? (
              <Button type="button" variant="outline" onClick={resetAccessTypeForm} disabled={accessTypeSubmitting}>
                Cancelar edicion
              </Button>
            ) : null}
            <Button type="submit" disabled={accessTypeSubmitting}>
              {accessTypeSubmitting
                ? 'Guardando...'
                : editingAccessTypeId
                  ? 'Actualizar'
                  : 'Crear'}
            </Button>
          </div>
        </form>

        <div className="rounded-md border max-h-[300px] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Layouts</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accessTypes.map((item) => {
                const id = String(item?._id || '');
                const active = item?.estadoAcces !== false;
                return (
                  <TableRow key={id}>
                    <TableCell>{String(item?.accessType || '-')}</TableCell>
                    <TableCell>
                      {item?.layout
                        ? <Badge variant="secondary" className="text-xs">{item.layout}</Badge>
                        : <span className="text-muted-foreground text-xs">—</span>
                      }
                    </TableCell>
                    <TableCell>
                      <Badge variant={active ? 'outline' : 'secondary'}>
                        {active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <AuditoriaCrudButton
                          entidad="ACCESO_SEGURIDAD_RUTA"
                          entidadId={id}
                          titulo={`Auditoría · ${String(item?.accessType || '')}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditAccessType(item)}
                          disabled={!active}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleDeactivateAccessType(id)}
                          disabled={!active}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
