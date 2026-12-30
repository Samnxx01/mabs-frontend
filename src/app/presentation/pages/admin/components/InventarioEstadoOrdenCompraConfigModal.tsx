import React from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { GobernanzaModuloDynamicMultiSelect } from '@/app/presentation/pages/admin/gobernanza/GobernanzaModuloDynamicMultiSelect';
import { useInventarioEstadoOrdenCompraConfigModal } from './hooks/useInventarioEstadoOrdenCompraConfigModal';
import type { InventarioEstadoOrdenCompraConfigModalProps } from './hooks/inventarioEstadoOrdenCompraConfigModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ESTADOS_ORDEN_COMPRA, AYUDA_TIPO_MOVIMIENTO_ESTADO } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';
export type { InventarioEstadoOrdenCompraConfigModalProps } from './hooks/inventarioEstadoOrdenCompraConfigModalTipos';

export default function InventarioEstadoOrdenCompraConfigModal(props: InventarioEstadoOrdenCompraConfigModalProps): React.ReactElement {
  const { open, onOpenChange, dominio = 'ORDEN_COMPRA', title = 'Parametrización estados — Orden de compra', description = 'Define el flujo: estado inicial, confirmación y acciones permitidas en cada estado.' } = props;
  const {
    codigosActivos,
    rowsVisibles,
    addOrUpdate,
    editRow,
    removeRow,
    save,
    draft,
    setDraft,
    editCodigo,
    saving,
    tipoMovimientoId,
    setTipoMovimientoId,
    codigosRelacionados,
    relacionOpen,
    setRelacionOpen,
    relacionDraft,
    setRelacionDraft,
    abrirRelacion,
    seleccionarEstadoRelacion,
    guardarRelacion,
    tiposMovimientoActivos,
    estadosActivos,
    opcionesCausal,
  } = useInventarioEstadoOrdenCompraConfigModal(props);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[1200px] overflow-y-auto border-border bg-background p-3 text-foreground sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventarioestadoordencompraconfigmodal-1" tema="estados de orden de compra" bloques={AYUDA_ESTADOS_ORDEN_COMPRA} />

        {dominio === 'INVENTORY_LEDGER' ? (
          <div className="space-y-2">
            <Label>Tipo de movimiento *</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={tipoMovimientoId || undefined} onValueChange={setTipoMovimientoId}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Selecciona tipo de movimiento" /></SelectTrigger>
                <SelectContent>
                  {tiposMovimientoActivos.map((tipo) => {
                    const id = String(tipo._id || tipo.iud || '');
                    return <SelectItem key={id} value={id}>{tipo.nombre} ({tipo.codigo})</SelectItem>;
                  })}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" onClick={abrirRelacion}>
                <Plus className="mr-2 h-4 w-4" /> Relacionar estado
              </Button>
            </div>
          </div>
        ) : null}

        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]">
          <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
            <p className="text-sm font-medium">{editCodigo ? `Editar ${editCodigo}` : 'Nuevo estado'}</p>
            <div className="space-y-2">
              <Label>Código *</Label>
              <Input
                value={draft.codigo}
                onChange={(e) => setDraft((p) => ({ ...p, codigo: e.target.value.toUpperCase() }))}
                placeholder="VERIFICACION"
                disabled={Boolean(editCodigo)}
              />
            </div>
            <div className="space-y-2">
              <Label>Nombre *</Label>
              <Input
                value={draft.nombre}
                onChange={(e) => setDraft((p) => ({ ...p, nombre: e.target.value }))}
                placeholder="Verificación"
              />
            </div>
            <div className="space-y-2">
              <Label>Descripción</Label>
              <Textarea
                value={draft.descripcion || ''}
                onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label>Orden</Label>
              <Input readOnly aria-description="Orden asignado automáticamente al guardar"
                type="number"
                min="0"
                value={String(draft.orden ?? 0)}
                onChange={(e) => setDraft((p) => ({ ...p, orden: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Estado destino al confirmar</Label>
              <Select
                value={draft.estadoDestinoConfirmacion || '__none__'}
                onValueChange={(v) => setDraft((p) => ({
                  ...p,
                  estadoDestinoConfirmacion: v === '__none__' ? '' : v,
                }))}
              >
                <SelectTrigger><SelectValue placeholder="Ninguno" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">—</SelectItem>
                  {codigosActivos.filter((c) => c !== draft.codigo).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 text-sm">
              {([
                ['esEstadoInicial', dominio === 'INVENTORY_LEDGER' ? 'Estado inicial del movimiento' : 'Estado inicial (al crear OC)'],
                ['permiteEditarOrden', dominio === 'INVENTORY_LEDGER' ? 'Permite editar solicitud' : 'Permite editar / eliminar OC'],
                ['permiteConfirmarOrden', dominio === 'INVENTORY_LEDGER' ? 'Permite confirmar movimiento' : 'Muestra botón Confirmar orden'],
                ['generaComprobanteContable', 'Genera comprobante al llegar a este estado'],
                ...(dominio === 'INVENTORY_LEDGER' ? [['aplicaKardex', 'Aplica existencias / kardex'] as const] : []),
                ['permiteComprobanteEntrada', 'Permite comprobante de entrada'],
                ['activo', 'Activo'],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex min-h-9 items-center gap-2 rounded-sm px-1">
                  <Checkbox
                    checked={Boolean(draft[key])}
                    onCheckedChange={() => setDraft((p) => ({ ...p, [key]: !p[key] }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <Button type="button" className="w-full sm:w-auto" onClick={addOrUpdate} disabled={saving}>
              <Plus className="mr-2 h-4 w-4" />
              {editCodigo ? 'Actualizar' : 'Agregar'}
            </Button>
          </div>

          <div className="space-y-3 lg:hidden">
            {rowsVisibles.map((r) => (
              <article key={r.codigo} className="min-w-0 rounded-md border border-border bg-card p-3">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-xs text-muted-foreground">{r.codigo}</p>
                    <p className="break-words text-sm font-medium text-foreground">{r.nombre}</p>
                  </div>
                  <Badge variant="secondary" className="shrink-0">Orden {r.orden}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {dominio === 'INVENTORY_LEDGER' ? (
                    <Badge variant={codigosRelacionados.has(r.codigo) ? 'default' : 'outline'}>
                      {codigosRelacionados.has(r.codigo) ? 'Relacionado' : 'Sin relacionar'}
                    </Badge>
                  ) : null}
                  {r.esEstadoInicial ? <Badge variant="secondary">Inicial</Badge> : null}
                  {r.permiteEditarOrden ? <Badge variant="outline">Edita</Badge> : null}
                  {r.permiteConfirmarOrden ? <Badge variant="outline">Confirma</Badge> : null}
                  {r.generaComprobanteContable ? <Badge variant="outline">Contable</Badge> : null}
                  {r.permiteComprobanteEntrada ? <Badge variant="outline">Entrada</Badge> : null}
                  {!r.activo ? <Badge variant="destructive">Inactivo</Badge> : null}
                </div>
                <div className="mt-3 text-xs">
                  <span className="text-muted-foreground">Destino al confirmar: </span>
                  <span className="break-all font-mono text-foreground">{r.estadoDestinoConfirmacion || '—'}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => editRow(r)}>Editar</Button>
                  <Button type="button" variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => removeRow(r.codigo)}>
                    <Trash2 className="mr-2 h-4 w-4" /> Desactivar
                  </Button>
                </div>
              </article>
            ))}
            {!rowsVisibles.length ? (
              <div className="rounded-md border border-border py-8 text-center text-sm text-muted-foreground">Sin estados parametrizados.</div>
            ) : null}
          </div>

          <div className="hidden overflow-x-auto rounded-md border border-border lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead className="text-center">Ord.</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead>Destino confirm.</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rowsVisibles.map((r) => (
                  <TableRow key={r.codigo}>
                    <TableCell className="font-mono text-xs">{r.codigo}</TableCell>
                    <TableCell className="text-sm">{r.nombre}</TableCell>
                    <TableCell className="text-center tabular-nums">{r.orden}</TableCell>
                    <TableCell>
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {dominio === 'INVENTORY_LEDGER' ? (
                          <Badge variant={codigosRelacionados.has(r.codigo) ? 'default' : 'outline'}>
                            {codigosRelacionados.has(r.codigo) ? 'Relacionado' : 'Sin relacionar'}
                          </Badge>
                        ) : null}
                        {r.esEstadoInicial ? <Badge variant="secondary">Inicial</Badge> : null}
                        {r.permiteEditarOrden ? <Badge variant="outline">Edita</Badge> : null}
                        {r.permiteConfirmarOrden ? <Badge variant="outline">Confirma</Badge> : null}
                        {r.generaComprobanteContable ? <Badge variant="outline">Contable</Badge> : null}
                        {r.permiteComprobanteEntrada ? <Badge variant="outline">Entrada</Badge> : null}
                        {!r.activo ? <Badge variant="destructive">Inactivo</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{r.estadoDestinoConfirmacion || '—'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="sm" onClick={() => editRow(r)}>Editar</Button>
                        <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => removeRow(r.codigo)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!rowsVisibles.length ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                      Sin estados parametrizados.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        </div>

        <Dialog open={relacionOpen} onOpenChange={setRelacionOpen}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-lg">
            <DialogHeader>
              <DialogTitle>Parametrizar tipo de movimiento–estado</DialogTitle>
              <DialogDescription>Seleccione un estado del catálogo y configure cómo participa en el flujo del tipo de movimiento actual.</DialogDescription>
            </DialogHeader>
            <AyudaFlujo id="btn-ayuda-inventarioestadoordencompraconfigmodal-2" tema="tipo de movimiento y estado" bloques={AYUDA_TIPO_MOVIMIENTO_ESTADO} />
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Estado *</Label>
                <Select value={relacionDraft.codigo || undefined} onValueChange={seleccionarEstadoRelacion}>
                  <SelectTrigger><SelectValue placeholder="Selecciona estado" /></SelectTrigger>
                  <SelectContent>
                    {estadosActivos.map((row) => (
                      <SelectItem key={row.codigo} value={row.codigo}>{row.nombre} ({row.codigo})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <GobernanzaModuloDynamicMultiSelect
                  id="causales-tipo-movimiento-estado"
                  label="Causales *"
                  placeholder="Selecciona una causal para agregar"
                  emptyHint="Sin causales activas parametrizadas"
                  emptySelectedHint="Seleccione una o varias causales."
                  selected={relacionDraft.causalIds || []}
                  onSelectedChange={(causalIds) => setRelacionDraft((prev) => ({ ...prev, causalIds }))}
                  options={opcionesCausal}
                />
                <p className="text-xs text-muted-foreground">
                  Puede seleccionar cualquier causal activa para relacionarla con este flujo. Si ya pertenece a otro tipo, se muestra su tipo actual como referencia.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Estado destino al confirmar</Label>
                <Select value={relacionDraft.estadoDestinoConfirmacion || '__none__'} onValueChange={(value) => setRelacionDraft((prev) => ({ ...prev, estadoDestinoConfirmacion: value === '__none__' ? '' : value }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">—</SelectItem>
                    {estadosActivos.filter((row) => row.codigo !== relacionDraft.codigo).map((row) => (
                      <SelectItem key={row.codigo} value={row.codigo}>{row.nombre} ({row.codigo})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {([
                ['esEstadoInicial', 'Estado inicial para este tipo'],
                ['permiteEditarOrden', 'Permite editar solicitud'],
                ['permiteConfirmarOrden', 'Permite confirmar movimiento'],
                ['aplicaKardex', 'Aplica existencias / kardex'],
                ['generaComprobanteContable', 'Genera comprobante contable'],
              ] as const).map(([field, label]) => (
                <label key={field} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={Boolean(relacionDraft[field])} onCheckedChange={() => setRelacionDraft((prev) => ({ ...prev, [field]: !prev[field] }))} />
                  {label}
                </label>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRelacionOpen(false)}>Cancelar</Button>
              <Button type="button" disabled={saving} onClick={() => void guardarRelacion()}>Guardar relación</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DialogFooter className="sticky -bottom-3 z-10 gap-2 border-t border-border bg-background pb-1 pt-3 sm:-bottom-6 sm:gap-0 sm:pb-0">
          <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" className="w-full sm:w-auto" onClick={() => void save()} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            Guardar parametrización
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

}
