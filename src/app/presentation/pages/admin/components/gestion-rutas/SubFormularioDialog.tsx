import { getAvailableComponents, getComponentLabel } from '@/app/router/componentRegistry';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'resolveRouteId' | 'resolveNodeTypeId' | 'normalizePath' | 'orderFourNodeTypes' | 'subFormParentOptions' | 'getRouteHierarchyLabel' | 'filteredSubFormParentOptions' | 'closeSubFormModal' | 'handleSubmitSubForm' | 'routes' | 'accessTypes' | 'subFormParentSearch' | 'setSubFormParentSearch' | 'isSubFormModalOpen' | 'subFormSubmitting' | 'subFormData' | 'setSubFormData'>;

/** Sección de la pantalla Gestión de Rutas (SubFormularioDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function SubFormularioDialog({ resolveRouteId, resolveNodeTypeId, normalizePath, orderFourNodeTypes, subFormParentOptions, getRouteHierarchyLabel, filteredSubFormParentOptions, closeSubFormModal, handleSubmitSubForm, routes, accessTypes, subFormParentSearch, setSubFormParentSearch, isSubFormModalOpen, subFormSubmitting, subFormData, setSubFormData }: Props) {
  return (
    <Dialog open={isSubFormModalOpen} onOpenChange={(open) => { if (!open) closeSubFormModal(); }}>
      <DialogContent className="sm:max-w-[580px]">
        <DialogHeader>
          <DialogTitle>Nuevo SubFormulario</DialogTitle>
          <DialogDescription>
            Crea un sub-formulario anidado bajo un formulario existente en la misma colección.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmitSubForm(e)}>
          <div className="grid gap-4 py-4 md:grid-cols-2">

            {/* Formulario padre */}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="sf-padreId">Formulario padre *</Label>
              {subFormParentOptions.length > 1 ? (
                <Select
                  value={subFormData.padreId || undefined}
                  onValueChange={(value) => {
                    setSubFormParentSearch('');
                    const padre = routes.find((r) => resolveRouteId(r) === value);
                    const prefix = padre?.path ? normalizePath(padre.path) + '/' : '';
                    setSubFormData((prev) => ({
                      ...prev,
                      padreId: value,
                      path: prefix,
                    }));
                  }}
                >
                  <SelectTrigger id="sf-padreId">
                    <SelectValue placeholder="Selecciona el formulario padre" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72 border-border bg-popover text-popover-foreground">
                    <div className="sticky top-0 z-10 border-b border-border bg-popover p-2">
                      <Input
                        value={subFormParentSearch}
                        onChange={(e) => setSubFormParentSearch(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder="Buscar formulario..."
                        className="h-9 border-input bg-background text-foreground placeholder:text-muted-foreground"
                      />
                    </div>
                    {filteredSubFormParentOptions.length > 0 ? (
                      filteredSubFormParentOptions.map((r) => (
                        <SelectItem key={resolveRouteId(r)} value={resolveRouteId(r)}>
                          {getRouteHierarchyLabel(r)}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        No hay resultados para la busqueda.
                      </div>
                    )}
                  </SelectContent>
                </Select>
              ) : subFormParentOptions.length === 1 ? (
                <Input
                  id="sf-padreId"
                  value={getRouteHierarchyLabel(subFormParentOptions[0])}
                  readOnly
                  className="bg-muted"
                />
              ) : null}
              {subFormParentOptions.length === 0 && (
                <p className="text-xs text-muted-foreground">No hay formularios disponibles.</p>
              )}
            </div>

            {orderFourNodeTypes.length > 0 && (
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="sf-tipoNodoId">Codigo parametrizado *</Label>
                {orderFourNodeTypes.length > 1 ? (
                  <Select
                    value={subFormData.tipoNodoId || undefined}
                    onValueChange={(value) =>
                      setSubFormData((prev) => ({
                        ...prev,
                        tipoNodoId: value,
                      }))
                    }
                  >
                    <SelectTrigger id="sf-tipoNodoId">
                      <SelectValue placeholder="Selecciona el codigo parametrizado" />
                    </SelectTrigger>
                    <SelectContent>
                      {orderFourNodeTypes.map((item) => (
                        <SelectItem key={resolveNodeTypeId(item)} value={resolveNodeTypeId(item)}>
                          {item.codigo}
                          <span className="text-muted-foreground text-xs ml-2">{item.nombre}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="sf-tipoNodoId"
                    value={`${orderFourNodeTypes[0].codigo} | ${orderFourNodeTypes[0].nombre}`}
                    readOnly
                    className="bg-muted"
                  />
                )}
              </div>
            )}

            {/* Nombre */}
            <div className="space-y-2">
              <Label htmlFor="sf-name">Nombre *</Label>
              <Input
                id="sf-name"
                value={subFormData.name}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Ej: Detalle Comisiones"
                required
              />
            </div>

            {/* Componente */}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="sf-component">Componente *</Label>
              <Input
                id="sf-component"
                list="componentes-subformulario-ruta"
                value={subFormData.component}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, component: e.target.value }))}
                placeholder="Ej: DetalleComisiones"
                required
              />
              <datalist id="componentes-subformulario-ruta">
                {getAvailableComponents().map((name) => <option key={name} value={name} label={getComponentLabel(name)} />)}
              </datalist>
              <p className="text-xs text-muted-foreground">
                Obligatorio para el subformulario y debe existir en el frontend.
              </p>
            </div>

            {/* Ruta editable con prefijo suite/módulo pre-cargado */}
            <div className="space-y-2">
              <Label htmlFor="sf-path">Ruta *</Label>
              <Input
                id="sf-path"
                value={subFormData.path}
                onChange={(e) => setSubFormData((prev) => ({ ...prev, path: e.target.value }))}
                placeholder="Selecciona el formulario padre para cargar el prefijo"
                required
              />
              <p className="text-xs text-muted-foreground">
                El prefijo se carga del formulario padre. Completa el segmento final (ej: <code>/detalle</code>).
              </p>
            </div>


            {/* Tipo de acceso */}
            <div className="space-y-2 md:col-span-2">
              <Label>Tipo de acceso</Label>
              <div className="rounded-md border p-3 flex flex-wrap gap-6">
                {accessTypes.filter((item) => item.estadoAcces !== false).map((item) => {
                  const id = String(item._id || '');
                  const selected = subFormData.accessType.includes(id);
                  return (
                    <label key={id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSubFormData((prev) => ({
                            ...prev,
                            accessType: checked
                              ? [...new Set([...prev.accessType, id])]
                              : prev.accessType.filter((v) => v !== id),
                          }));
                        }}
                      />
                      <span>{String(item.layout || item.accessType || 'N/A')}</span>
                    </label>
                  );
                })}
              </div>
            </div>


          </div>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
            <Button type="button" variant="outline" onClick={closeSubFormModal} disabled={subFormSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={subFormSubmitting}>
              {subFormSubmitting ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Guardando...</>
              ) : 'Crear SubFormulario'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
