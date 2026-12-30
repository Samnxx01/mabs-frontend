import Precarga from '@/app/presentation/components/common/Precarga';
import { GovernedButton } from '@/app/presentation/actions';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Building2, Loader2, Pencil, Plus, RefreshCw, Save, ShieldCheck, Trash2 } from 'lucide-react';
import React from 'react';
import { useInventarioProveedorModal } from './hooks/useInventarioProveedorModal';
import { InventarioProveedorModalProps, getTipoProveedorId, getDepartamentoNombre } from './hooks/inventarioProveedorModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_PROVEEDOR, AYUDA_TIPO_PROVEEDOR } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

export type { InventarioProveedorDraft } from '@/app/types/inventarioProductosPresentacion';


export default function InventarioProveedorModal(props: InventarioProveedorModalProps): React.ReactElement {
  const { open, saving, onOpenChange, showTrigger = false, triggerClassName = '', triggerActionId, proveedor = null } = props;
  const {
    bloqueo,
    ciudades,
    opcionesTipoProveedor,
    update,
    handleSubmit,
    toggleResponsabilidad,
    crearCatalogoResponsabilidades,
    iniciarEdicionTipo,
    cancelarEdicionTipo,
    guardarTipoProveedor,
    confirmarEliminarTipo,
    draft,
    setDraft,
    tiposProveedor,
    paises,
    departamentos,
    loadingCatalogos,
    tipoModalOpen,
    setTipoModalOpen,
    tipoDraft,
    setTipoDraft,
    savingTipo,
    editingTipoId,
    tipoDeleteTarget,
    setTipoDeleteTarget,
    tipoDeleteBusy,
    responsabilidades,
    loadingResponsabilidades,
    seedingResponsabilidades,
  } = useInventarioProveedorModal(props);

  return (
    <>
      {showTrigger ? (
        <GovernedButton
          actionId={triggerActionId || 'inventory.purchases.providers.create'}
          type="button"
          variant="outline"
          size="sm"
          className={triggerClassName}
          onClick={() => onOpenChange(true)}
          disabled={saving}
        >
          <Building2 className="mr-2 h-4 w-4" />
          Nuevo proveedor
        </GovernedButton>
      ) : null}

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-lg overflow-y-auto border-border bg-background text-foreground sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              {proveedor ? 'Editar proveedor' : 'Nuevo proveedor'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Registra el proveedor para usar sus datos al crear ordenes de compra.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-inventarioproveedormodal-1" tema="proveedor" bloques={AYUDA_PROVEEDOR} />
          <BloqueoFormularioAviso estado={bloqueo} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Nombre o razon social *</Label>
              <Input
                value={draft.nombre}
                onChange={(e) => update('nombre', e.target.value)}
                placeholder="Ej. Distribuidora Central SAS"
                className="border-input bg-background"
              />
            </div>

            <div className="space-y-2">
              <Label>NIT *</Label>
              <Input
                value={draft.nit}
                onChange={(e) => update('nit', e.target.value)}
                placeholder="900123456-7"
                className="border-input bg-background"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Tipo de proveedor</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-primary"
                  onClick={() => setTipoModalOpen(true)}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Parametrizar
                </Button>
              </div>
              <Select
                value={draft.tipoProveedorId}
                onValueChange={(value) => update('tipoProveedorId', value)}
                disabled={loadingCatalogos}
              >
                <SelectTrigger className="border-input bg-background">
                  <SelectValue placeholder={loadingCatalogos ? <Precarga variante="linea" mensaje="Cargando tipos" /> : 'Selecciona tipo'} />
                </SelectTrigger>
                <SelectContent className="border-border bg-popover text-popover-foreground">
                  {opcionesTipoProveedor.map((tipo) => (
                    <SelectItem key={getTipoProveedorId(tipo)} value={getTipoProveedorId(tipo)}>
                      {tipo.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Pais</Label>
              <Select
                value={draft.paisId}
                onValueChange={(value) => setDraft((prev) => ({ ...prev, paisId: value, departamentoId: '', ciudadId: '' }))}
                disabled={loadingCatalogos}
              >
                <SelectTrigger className="border-input bg-background">
                  <SelectValue placeholder="Selecciona pais" />
                </SelectTrigger>
                <SelectContent className="border-border bg-popover text-popover-foreground">
                  {paises.map((pais) => (
                    <SelectItem key={pais.Id} value={String(pais.Id)}>
                      {pais.nombre_pais}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Departamento</Label>
              <Select
                value={draft.departamentoId}
                onValueChange={(value) => setDraft((prev) => ({ ...prev, departamentoId: value, ciudadId: '' }))}
                disabled={loadingCatalogos || !draft.paisId}
              >
                <SelectTrigger className="border-input bg-background">
                  <SelectValue placeholder="Selecciona departamento" />
                </SelectTrigger>
                <SelectContent className="max-h-72 border-border bg-popover text-popover-foreground">
                  {departamentos.map((dep) => (
                    <SelectItem key={dep.departamentoId} value={String(dep.departamentoId)}>
                      {getDepartamentoNombre(dep)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Ciudad</Label>
              <Select
                value={draft.ciudadId}
                onValueChange={(value) => update('ciudadId', value)}
                disabled={loadingCatalogos || !draft.departamentoId}
              >
                <SelectTrigger className="border-input bg-background">
                  <SelectValue placeholder={draft.departamentoId ? 'Selecciona ciudad' : 'Primero el departamento'} />
                </SelectTrigger>
                <SelectContent className="max-h-72 border-border bg-popover text-popover-foreground">
                  {ciudades.map((ciudad) => (
                    <SelectItem key={ciudad.ciudadId} value={String(ciudad.ciudadId)}>
                      {ciudad.nombre_ciudad}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Correo</Label>
              <Input
                type="email"
                value={draft.correo}
                onChange={(e) => update('correo', e.target.value)}
                placeholder="contacto@empresa.com"
                className="border-input bg-background"
              />
            </div>

            <div className="space-y-2">
              <Label>Telefono</Label>
              <Input
                value={draft.telefono}
                onChange={(e) => update('telefono', e.target.value)}
                placeholder="+57 ..."
                className="border-input bg-background"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Direccion</Label>
              <Textarea
                value={draft.direccion}
                onChange={(e) => update('direccion', e.target.value)}
                placeholder="Direccion fiscal u oficina principal"
                rows={2}
                className="resize-none border-input bg-background"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-3 self-end rounded-md border border-border bg-muted/20 px-3 py-2.5">
              <Checkbox
                checked={draft.aplicaIva}
                onCheckedChange={(value) => setDraft((prev) => ({ ...prev, aplicaIva: value === true }))}
                disabled={saving}
              />
              <span>
                <span className="block text-sm font-medium text-foreground">Aplica IVA</span>
                <span className="block text-xs text-muted-foreground">Las compras a este proveedor están gravadas.</span>
              </span>
            </label>

            <div className="space-y-3 rounded-md border border-border bg-muted/20 p-3 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Obligaciones / responsabilidades fiscales DIAN
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Relaciónalas ahora con el proveedor. R-99-PN excluye las demás opciones.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void crearCatalogoResponsabilidades()}
                  disabled={loadingResponsabilidades || seedingResponsabilidades}
                >
                  {seedingResponsabilidades ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                  {responsabilidades.length ? 'Completar catálogo' : 'Crear catálogo DIAN'}
                </Button>
              </div>

              {loadingResponsabilidades ? (
                <Precarga variante="seccion" mensaje="Cargando obligaciones" />
              ) : responsabilidades.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay obligaciones parametrizadas. Usa “Crear catálogo DIAN” para registrarlas sin salir del formulario.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {responsabilidades.map((item) => (
                    <label key={item.codigo} className="flex cursor-pointer items-start gap-2 rounded-md border border-border bg-background p-2 text-sm">
                      <Checkbox
                        checked={draft.responsabilidadesFiscales.includes(item.codigo)}
                        onCheckedChange={() => toggleResponsabilidad(item.codigo)}
                        disabled={saving}
                        className="mt-0.5"
                      />
                      <span><strong>{item.codigo}</strong> — {item.nombre}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void handleSubmit()} disabled={saving || bloqueo.soloLectura}>
              <Save className="mr-2 h-4 w-4" />
              {proveedor ? 'Actualizar proveedor' : 'Guardar proveedor'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={tipoModalOpen} onOpenChange={setTipoModalOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-xl overflow-y-auto border-border bg-background text-foreground sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Tipo de proveedor</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Administra el catálogo usado en el formulario de proveedores: crea, edita o elimina tipos que no tengan proveedores asociados.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-inventarioproveedormodal-2" tema="tipo de proveedor" bloques={AYUDA_TIPO_PROVEEDOR} />

          <div className="max-h-44 space-y-2 overflow-y-auto rounded-md border border-border bg-muted/20 p-2">
            {tiposProveedor.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">No hay tipos registrados. Usa el formulario inferior para crear el primero.</p>
            ) : (
              tiposProveedor.map((tipo) => (
                <div
                  key={getTipoProveedorId(tipo)}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-card px-2 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{tipo.nombre}</p>
                    <p className="text-xs text-muted-foreground">{tipo.codigo}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Editar"
                      onClick={() => iniciarEdicionTipo(tipo)}
                      disabled={savingTipo || tipoDeleteBusy}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      title="Eliminar"
                      onClick={() => setTipoDeleteTarget(tipo)}
                      disabled={savingTipo || tipoDeleteBusy}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4 border-t border-border pt-4">
            <p className="text-sm font-medium text-foreground">{editingTipoId ? 'Editar tipo' : 'Nuevo tipo'}</p>
            <div className="space-y-2">
              <Label>Nombre *</Label>
              <Input
                value={tipoDraft.nombre}
                onChange={(e) => setTipoDraft((prev) => ({ ...prev, nombre: e.target.value }))}
                placeholder="Ej. Materia prima"
                className="border-input bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label>{editingTipoId ? 'Código *' : 'Código'}</Label>
              <Input
                value={tipoDraft.codigo}
                onChange={(e) => setTipoDraft((prev) => ({ ...prev, codigo: e.target.value }))}
                placeholder="Ej. MATERIA_PRIMA (vacío = se genera al guardar)"
                className="border-input bg-background"
                disabled={savingTipo}
              />
              {!editingTipoId ? (
                <p className="text-xs text-muted-foreground">Si lo dejas vacío, se generará a partir del nombre.</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>Descripción</Label>
              <Textarea
                value={tipoDraft.descripcion}
                onChange={(e) => setTipoDraft((prev) => ({ ...prev, descripcion: e.target.value }))}
                rows={2}
                className="resize-none border-input bg-background"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            {editingTipoId ? (
              <Button type="button" variant="outline" onClick={cancelarEdicionTipo} disabled={savingTipo || tipoDeleteBusy}>
                Cancelar edición
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => setTipoModalOpen(false)} disabled={savingTipo}>
              Cerrar
            </Button>
            <Button
              type="button"
              onClick={() => void guardarTipoProveedor()}
              disabled={savingTipo || !tipoDraft.nombre.trim() || tipoDeleteBusy}
            >
              <Save className="mr-2 h-4 w-4" />
              {editingTipoId ? 'Guardar cambios' : 'Guardar tipo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!tipoDeleteTarget}
        onOpenChange={(next) => {
          if (!next && !tipoDeleteBusy) setTipoDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="border-border bg-background">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar tipo de proveedor</AlertDialogTitle>
            <AlertDialogDescription>
              {tipoDeleteTarget ? (
                <>
                  Se eliminará el tipo <span className="font-semibold text-foreground">{tipoDeleteTarget.nombre}</span> ({tipoDeleteTarget.codigo}
                  ). Solo es posible si ningún proveedor lo está usando.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel disabled={tipoDeleteBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                void confirmarEliminarTipo();
              }}
              disabled={tipoDeleteBusy}
            >
              {tipoDeleteBusy ? 'Eliminando…' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

}
