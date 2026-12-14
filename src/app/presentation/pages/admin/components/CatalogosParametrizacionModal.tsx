import { Library, Pencil, Plus, Power } from 'lucide-react';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useCatalogosParametrizacionModal } from './hooks/useCatalogosParametrizacionModal';
import { Props, ETIQUETA_GRUPO, idDe } from './hooks/catalogosParametrizacionModalTipos';

export default function CatalogosParametrizacionModal(props: Props): React.ReactElement {
  const { open, onOpenChange } = props;
  const {
    bloqueo,
    abrirForm,
    guardar,
    alternarEstado,
    grupos,
    grupo,
    setGrupo,
    valores,
    loading,
    guardando,
    editando,
    formAbierto,
    setFormAbierto,
    draft,
    setDraft,
    nuevoGrupo,
    setNuevoGrupo,
  } = useCatalogosParametrizacionModal(props);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Library className="h-5 w-5 text-primary" />
              Parametrización de catálogos
            </DialogTitle>
            <DialogDescription>
              Valores que alimentan los selectores y validaciones del sistema (estados, tipos de descuento, etc.).
              Un valor en uso por carritos no se puede desactivar.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1">
            <Label htmlFor="catalogo-grupo">Catálogo</Label>
            <select
              id="catalogo-grupo"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={grupo}
              onChange={(e) => setGrupo(e.target.value)}
            >
              {grupos.map((g) => (
                <option key={g} value={g}>{ETIQUETA_GRUPO[g] ? `${ETIQUETA_GRUPO[g]} (${g})` : g}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Orden</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {valores.map((v) => (
                  <TableRow key={idDe(v) || v.codigo}>
                    <TableCell className="font-medium">
                      {v.codigo}
                      {v.esSistema ? <Badge variant="outline" className="ml-1">Sistema</Badge> : null}
                    </TableCell>
                    <TableCell>{v.nombre}</TableCell>
                    <TableCell>{v.orden ?? 0}</TableCell>
                    <TableCell>{v.estado ? 'Activo' : 'Inactivo'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <AuditoriaCrudButton entidad="CATALOGO_VALOR" entidadId={idDe(v)} titulo={`Auditoría · ${v.codigo}`} recursoEnVivo="catalogos-valores" />
                        <Button type="button" variant="ghost" size="icon" title="Editar" onClick={() => abrirForm(v)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title={v.estado ? 'Desactivar' : 'Reactivar'}
                          onClick={() => void alternarEstado(v)}
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && !valores.length ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                      Sin valores en este catálogo.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
            <Button type="button" onClick={() => abrirForm(null)}>
              <Plus className="mr-2 h-4 w-4" /> Agregar valor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={formAbierto} onOpenChange={setFormAbierto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar valor' : 'Agregar valor'}</DialogTitle>
            <DialogDescription>
              {editando ? `Catálogo ${grupo}` : 'Se crea en el catálogo seleccionado, o escriba uno nuevo.'}
            </DialogDescription>
          </DialogHeader>
          <BloqueoFormularioAviso estado={bloqueo} />
          <div className="space-y-3">
            {!editando ? (
              <div className="space-y-1">
                <Label htmlFor="cat-nuevo-grupo">Nuevo catálogo (opcional)</Label>
                <Input
                  id="cat-nuevo-grupo"
                  value={nuevoGrupo}
                  placeholder={grupo || 'EJ_NUEVO_CATALOGO'}
                  onChange={(e) => setNuevoGrupo(e.target.value)}
                />
              </div>
            ) : null}
            <div className="space-y-1">
              <Label htmlFor="cat-codigo">Código</Label>
              <Input
                id="cat-codigo"
                value={draft.codigo}
                disabled={Boolean(editando)}
                onChange={(e) => setDraft((p) => ({ ...p, codigo: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-nombre">Nombre</Label>
              <Input id="cat-nombre" value={draft.nombre} onChange={(e) => setDraft((p) => ({ ...p, nombre: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-desc">Descripción</Label>
              <Input id="cat-desc" value={draft.descripcion} onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-orden">Orden</Label>
              <Input readOnly aria-description="Orden asignado automáticamente al guardar"
                id="cat-orden"
                type="number"
                min={0}
                className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                onWheel={(e) => e.currentTarget.blur()}
                value={draft.orden}
                onChange={(e) => setDraft((p) => ({ ...p, orden: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFormAbierto(false)}>Cancelar</Button>
            <Button type="button" disabled={guardando || bloqueo.soloLectura} onClick={() => void guardar()}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

}
