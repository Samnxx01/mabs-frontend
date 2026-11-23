import { Button } from '@/components/ui/button';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Edit, Trash2 } from 'lucide-react';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'resolveNodeTypeId' | 'normalizeNodeTypeCode' | 'nextNodeTypeOrder' | 'nodeTypeCodePreview' | 'nodeTypeCodeExists' | 'nodeTypeRowsByFilteredCode' | 'getNodeTypeHierarchyByCode' | 'resetNodeTypeForm' | 'startEditNodeType' | 'handleCreateNodeType' | 'handleDeactivateNodeType' | 'handleMigrarTipoNodoRutas' | 'openNodeTypeCodeModal' | 'isNodeTypeModalOpen' | 'setIsNodeTypeModalOpen' | 'nodeTypeSubmitting' | 'migratingNodeTypes' | 'nodeTypeForm' | 'setNodeTypeForm' | 'nodeTypeCodeTouched' | 'editingNodeTypeId' | 'editingNodeTypeOrder' | 'setEditingNodeTypeOrder'>;

/** Sección de la pantalla Gestión de Rutas (TiposNodoDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function TiposNodoDialog({ resolveNodeTypeId, normalizeNodeTypeCode, nextNodeTypeOrder, nodeTypeCodePreview, nodeTypeCodeExists, nodeTypeRowsByFilteredCode, getNodeTypeHierarchyByCode, resetNodeTypeForm, startEditNodeType, handleCreateNodeType, handleDeactivateNodeType, handleMigrarTipoNodoRutas, openNodeTypeCodeModal, isNodeTypeModalOpen, setIsNodeTypeModalOpen, nodeTypeSubmitting, migratingNodeTypes, nodeTypeForm, setNodeTypeForm, nodeTypeCodeTouched, editingNodeTypeId, editingNodeTypeOrder, setEditingNodeTypeOrder }: Props) {
  return (
    <Dialog
      open={isNodeTypeModalOpen}
      onOpenChange={(open) => {
        setIsNodeTypeModalOpen(open);
        if (!open) resetNodeTypeForm();
      }}
    >
      <DialogContent className="sm:max-w-[660px]">
        <DialogHeader>
          <DialogTitle>Parametrizacion de Tipos de Nodo</DialogTitle>
          <DialogDescription>
            Todo dinamico: crea y desactiva tipos de nodo sin hardcode.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void handleCreateNodeType(e)} className="grid gap-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Codigo</Label>
              <div className="flex flex-col gap-2 sm:flex-row [&>button]:w-full sm:[&>button]:w-auto">
                <Input
                  value={nodeTypeForm.codigo}
                  readOnly
                  placeholder="SUBFORMULARIO"
                  className="bg-muted cursor-pointer"
                  onClick={openNodeTypeCodeModal}
                />
                <Button type="button" variant="outline" onClick={openNodeTypeCodeModal}>
                  Parametrizar codigo
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Define el codigo desde el submodal y luego ese registro se consumira por defecto o en un select.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={nodeTypeForm.nombre}
                onChange={(e) => {
                  const nombre = e.target.value;
                  setNodeTypeForm((prev) => ({
                    ...prev,
                    nombre,
                    codigo: nodeTypeCodeTouched ? prev.codigo : normalizeNodeTypeCode(nombre),
                    codigoCatalogoId: nodeTypeCodeTouched ? prev.codigoCatalogoId : '',
                  }));
                }}
                placeholder="Subformulario"
              />
            </div>
          </div>
            <div className="space-y-2">
            <Label>{editingNodeTypeId ? 'Orden' : 'Orden siguiente'}</Label>
            <Input
              type="number"
              value={editingNodeTypeId ? String(editingNodeTypeOrder) : String(nextNodeTypeOrder)}
              readOnly={!editingNodeTypeId}
              className={!editingNodeTypeId ? 'bg-muted' : ''}
              onChange={(e) => { if (editingNodeTypeId) setEditingNodeTypeOrder(Number(e.target.value)); }}
            />
          </div>
          <div className="space-y-2">
            <Label>Descripcion</Label>
            <Input
              value={nodeTypeForm.descripcion}
              onChange={(e) => setNodeTypeForm({ ...nodeTypeForm, descripcion: e.target.value })}
              placeholder="Nivel raiz"
            />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
            {editingNodeTypeId && (
              <Button type="button" variant="outline" onClick={resetNodeTypeForm}>
                Cancelar edición
              </Button>
            )}
            <Button
              type="submit"
              disabled={nodeTypeSubmitting || !nodeTypeCodePreview || (!editingNodeTypeId && nodeTypeCodeExists)}
            >
              {nodeTypeSubmitting ? 'Guardando...' : editingNodeTypeId ? 'Actualizar tipo' : 'Guardar tipo'}
            </Button>
          </div>
        </form>
        <div className="mb-1 flex [&>button]:w-full sm:justify-end sm:[&>button]:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={migratingNodeTypes}
            onClick={handleMigrarTipoNodoRutas}
          >
            {migratingNodeTypes ? 'Migrando...' : 'Migrar jerarquía'}
          </Button>
        </div>
        <div className="rounded-md border max-h-[260px] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Codigo</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Jerarquia</TableHead>
                <TableHead>Orden</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Accion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {nodeTypeRowsByFilteredCode.map((item) => (
                <TableRow key={resolveNodeTypeId(item)}>
                  <TableCell>{item.codigo}</TableCell>
                  <TableCell>{item.nombre}</TableCell>
                  <TableCell>{getNodeTypeHierarchyByCode(item) || '-'}</TableCell>
                  <TableCell>{item.order}</TableCell>
                  <TableCell>
                    <Badge variant={item.estado ? 'outline' : 'secondary'}>
                      {item.estado ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right flex justify-end gap-1">
                    <AuditoriaCrudButton
                      entidad="TIPO_NODO_RUTA"
                      entidadId={resolveNodeTypeId(item)}
                      titulo={`Auditoría · ${item.codigo}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => startEditNodeType(item)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!item.estado}
                      onClick={() => handleDeactivateNodeType(resolveNodeTypeId(item))}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {nodeTypeRowsByFilteredCode.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                    No encontramos jerarquia para el codigo filtrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
