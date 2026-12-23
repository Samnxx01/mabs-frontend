import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Loader2, Tag } from 'lucide-react';
import { etiquetaTipoReglaVenta, resumenValorReglaVentaCatalogo } from '@/app/services/reglasVentasService';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Pencil, Trash2 } from 'lucide-react';
import TipoReglaVentaModal from './TipoReglaVentaModal';
import CatalogosParametrizacionModal from './CatalogosParametrizacionModal';
import { useReglasVentasModal } from './hooks/useReglasVentasModal';
import { ReglasVentasModalProps } from './hooks/reglasVentasModalTipos';
import EstadoReglaVentaBadges from './EstadoReglaVentaBadges';
import AlcanceFormularioCampos from '@/app/presentation/components/common/AlcanceFormularioCampos';

export default function ReglasVentasModal(props: ReglasVentasModalProps): React.ReactElement {
  const { open, onOpenChange } = props;
  const {
    tiposActivos,
    tiposEnSelect,
    conservarTipo,
    resetForm,
    startEdit,
    handleSave,
    handleDelete,
    reglas,
    errorCarga,
    loading,
    saving,
    editingCodigo,
    form,
    setForm,
    setTiposRefreshKey,
    tipoModalOpen,
    setTipoModalOpen,
    catalogosModalOpen,
    setCatalogosModalOpen,
    tipos,
    loadingTipos,
    labelPorCodigo,
    alcance,
    cambiarAlcance,
    guardarSoloAlcance,
    guardandoAlcance,
  } = useReglasVentasModal(props);

  return (

    <>

      <Dialog open={open} onOpenChange={onOpenChange}>

        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">

          <DialogHeader>

            <div className="flex items-start justify-between gap-3 pr-8">

              <DialogTitle>Reglas de venta (carrito)</DialogTitle>

              <Button

                type="button"

                variant="outline"

                size="sm"

                className="shrink-0"

                onClick={() => setTipoModalOpen(true)}

              >

                <Tag className="mr-2 h-4 w-4" />

                Parametrizar tipos

              </Button>

              <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => setCatalogosModalOpen(true)}>
                Catálogos
              </Button>

            </div>

          </DialogHeader>



          <p className="text-sm text-muted-foreground">

            Defina aqui solo el concepto de cada regla (codigo, nombre y tipo). El porcentaje, cantidad

            maxima u otro valor se asigna al editar cada producto; si el producto tiene la regla activa,

            el carrito exige ese valor parametrizado.

          </p>



          {form ? (

            <div className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
              {editingCodigo && !alcance.puedeParametrizar && <div className="md:col-span-2">
                <Label htmlFor="rv-propietario">Tenant propietario</Label>
                <select id="rv-propietario" className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                  value={form.tenantPropietarioId || form.tenantId || ''}
                  disabled={saving || alcance.loading || !alcance.opciones.length}
                  onChange={e => cambiarAlcance({ tenantPropietarioId: e.target.value })}>
                  {!alcance.opciones.some(o => o.tenantId === form.tenantId) &&
                    <option value={form.tenantId}>Conservar propietario actual</option>}
                  {alcance.opciones.map(o => <option key={o.tenantId} value={o.tenantId}>{o.label}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">Los cambios afectan a todos los tenants que usan esta regla.</p>
              </div>}
              {alcance.puedeParametrizar && <div className="md:col-span-2">
                <AlcanceFormularioCampos value={form} opciones={alcance.opciones}
                  tenantPredeterminado={form.tenantId || alcance.tenantId} loading={alcance.loading}
                  error={alcance.error} disabled={saving}
                  textoGuardarAlcance={editingCodigo ? 'Guardar alcance de esta regla' : 'Guardar alcance de existentes y nuevos'}
                  onChange={cambiarAlcance} onGuardarAlcance={guardarSoloAlcance} guardandoAlcance={guardandoAlcance} />
                <p className="mt-2 text-xs text-muted-foreground">Al editar una regla, guarda su alcance. Sin una regla seleccionada, DIOS raíz aplica el alcance a todos los registros existentes de este formulario en la base actual, aunque tengan otro propietario, y a las nuevas altas.</p>
              </div>}

              <div className="space-y-3">

                <Label htmlFor="rv-codigo">Codigo</Label>

                <Input

                  id="rv-codigo"

                  value={form.codigo || ''}

                  disabled={Boolean(editingCodigo)}

                  onChange={(e) => setForm((prev) => prev ? ({ ...prev, codigo: e.target.value.toUpperCase() }) : prev)}

                  placeholder="MAX_CANTIDAD_CARRITO"

                />

                <Label htmlFor="rv-nombre">Nombre</Label>

                <Input

                  id="rv-nombre"

                  value={form.nombre}

                  onChange={(e) => setForm((prev) => prev ? ({ ...prev, nombre: e.target.value }) : prev)}

                />

                <div className="space-y-2">

                  <div className="flex items-center justify-between gap-2">

                    <Label htmlFor="rv-tipo">Tipo</Label>

                    {loadingTipos ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}

                  </div>

                  <select

                    id="rv-tipo"

                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"

                    value={form.tipo}

                    disabled={loadingTipos || !tiposEnSelect.length}

                    onChange={(e) => setForm((prev) => prev ? ({ ...prev, tipo: e.target.value }) : prev)}

                  >

                    {conservarTipo && !tiposEnSelect.some(t => t.codigo === form.tipo) && (
                      <option value={form.tipo}>{form.tipo} (actual)</option>
                    )}
                    {tiposEnSelect.map((tipo) => (

                      <option key={tipo.codigo} value={tipo.codigo} disabled={tipo.estado === false}>

                        {tipo.nombre} ({tipo.codigo}){tipo.estado === false ? ' — inactivo' : ''}

                      </option>

                    ))}

                  </select>

                </div>

              </div>

              <div className="space-y-3">

                <Label htmlFor="rv-descripcion">Descripcion</Label>

                <Textarea

                  id="rv-descripcion"

                  value={form.descripcion || ''}

                  onChange={(e) => setForm((prev) => prev ? ({ ...prev, descripcion: e.target.value }) : prev)}

                  rows={4}

                />

                <div className="flex items-center justify-between rounded-md border px-3 py-2">

                  <Label htmlFor="rv-carrito">Aplica en carrito</Label>

                  <Switch

                    id="rv-carrito"

                    checked={form.aplicaEnCarrito !== false}

                    onCheckedChange={(checked) => setForm((prev) => prev ? ({ ...prev, aplicaEnCarrito: checked }) : prev)}

                  />

                </div>

                <div className="flex items-center justify-between rounded-md border px-3 py-2">

                  <Label htmlFor="rv-estado">Activa</Label>

                  <Switch

                    id="rv-estado"

                    checked={form.estado !== false}

                    onCheckedChange={(checked) => setForm((prev) => prev ? ({ ...prev, estado: checked }) : prev)}

                  />

                </div>

              </div>

            </div>

          ) : null}



          <DialogFooter className="gap-2 sm:justify-start">

            <Button

              onClick={() => { void handleSave(); }}

              disabled={
                guardandoAlcance || saving

                || !form?.nombre.trim()

                || loadingTipos

                || !form?.tipo

                || (!conservarTipo && !tiposActivos.some((t) => t.codigo === form.tipo))

              }

            >

              {editingCodigo ? 'Actualizar regla' : 'Crear regla'}

            </Button>

            {editingCodigo && (

              <Button variant="outline" onClick={resetForm}>Cancelar edicion</Button>

            )}

          </DialogFooter>



          <div className="overflow-x-auto">

          <Table>

            <TableHeader>

              <TableRow>

                <TableHead>Codigo</TableHead>

                <TableHead>Nombre</TableHead>

                <TableHead>Tipo</TableHead>

                <TableHead>Valor en producto</TableHead>

                <TableHead>Carrito</TableHead>

                <TableHead>Estado</TableHead>

                <TableHead className="text-right">Accion</TableHead>

              </TableRow>

            </TableHeader>

            <TableBody>

              {loading ? (

                <TableRow><TableCell colSpan={7}><Precarga variante="seccion" mensaje="Cargando" /></TableCell></TableRow>

              ) : reglas.length === 0 ? (
                <TableRow><TableCell colSpan={7} role={errorCarga ? 'alert' : 'status'}>
                  {errorCarga || 'No se encontraron reglas propias o compartidas para los tenants de tu sesión. DIOS raíz puede aplicar alcance a las reglas existentes de otros propietarios.'}
                </TableCell></TableRow>
              ) : reglas.map((regla) => (

                <TableRow key={regla.iud || regla._id || `${regla.tenantId}:${regla.codigo}`}>

                  <TableCell className="font-mono text-xs">
                    {regla.codigo}
                    {regla.tenantId && <span className="block max-w-48 break-all text-muted-foreground">
                      {alcance.opciones.find(o => o.tenantId === regla.tenantId)?.label || regla.tenantId}
                    </span>}
                  </TableCell>

                  <TableCell>{regla.nombre}{regla.editable === false && <span className="block text-xs text-muted-foreground">Sin permiso de edición</span>}</TableCell>

                  <TableCell>{labelPorCodigo(regla.tipo) || etiquetaTipoReglaVenta(regla.tipo, tipos)}</TableCell>

                  <TableCell className="text-muted-foreground">{resumenValorReglaVentaCatalogo(regla, tipos)}</TableCell>

                  <TableCell>{regla.aplicaEnCarrito ? 'Si' : 'No'}</TableCell>

                  <TableCell><EstadoReglaVentaBadges regla={regla} tipos={tipos} className="flex-col items-start" /></TableCell>

                  <TableCell className="text-right">

                    <Button variant="ghost" size="icon" disabled={regla.editable === false} onClick={() => startEdit(regla)}>

                      <Pencil className="h-4 w-4" />

                    </Button>

                    {!regla.esSistema && regla.eliminable !== false && regla.editable !== false && (

                      <Button variant="ghost" size="icon" onClick={() => { void handleDelete(regla); }}>

                        <Trash2 className="h-4 w-4 text-destructive" />

                      </Button>

                    )}

                  </TableCell>

                </TableRow>

              ))}

            </TableBody>

          </Table>

          </div>

        </DialogContent>

      </Dialog>



      <CatalogosParametrizacionModal open={catalogosModalOpen} onOpenChange={setCatalogosModalOpen} />

      <TipoReglaVentaModal

        open={tipoModalOpen}

        onOpenChange={setTipoModalOpen}

        saving={saving}

        onTiposActualizados={() => setTiposRefreshKey((k) => k + 1)}

      />

    </>

  );


}
