import React from 'react';
import { ClipboardList, Download, FileJson, Loader2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { GovernedButton, INVENTORY_PURCHASE_ACTION_IDS } from '@/app/presentation/actions';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useInventarioOrdenCompraModal } from './hooks/useInventarioOrdenCompraModal';
import { moneyCo, topeDescuentoLinea, calcSubtotalLinea, calcTotalLinea, getProveedorId, InventarioOrdenCompraModalProps } from './hooks/inventarioOrdenCompraModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ORDEN_COMPRA } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';
export type { InventarioOrdenCompraModalProps } from './hooks/inventarioOrdenCompraModalTipos';

export default function InventarioOrdenCompraModal(props: InventarioOrdenCompraModalProps): React.ReactElement {
  const { open, saving, onOpenChange, proveedores, ordenEdicion = null, showTrigger = false, triggerClassName = '', triggerActionId, onAntesNuevaOrden } = props;
  const {
    bodegasActivas,
    productosConSku,
    archivoJsonRef,
    esEdicion,
    importarOrdenesJson,
    descargarPlantilla,
    addLine,
    removeLine,
    updateLine,
    editarImpuestoManual,
    restaurarTarifaParametrizada,
    cambiarProveedor,
    asignarProductoALinea,
    onSkuChange,
    filtrarProductosParaLinea,
    asignarProductoPorNombreALinea,
    totalOrden,
    guardar,
    numeroRemision,
    setNumeroRemision,
    numeroFacturaElectronico,
    setNumeroFacturaElectronico,
    concepto,
    setConcepto,
    justificacion,
    setJustificacion,
    proveedorId,
    lines,
    enviando,
    importandoJson,
    siguienteNumeroOrden,
  } = useInventarioOrdenCompraModal(props);

  return (
    <>
      {showTrigger ? (
        <GovernedButton
          actionId={triggerActionId || 'inventory.purchases.orders.create'}
          type="button"
          variant="outline"
          size="sm"
          className={triggerClassName}
          onClick={() => {
            onAntesNuevaOrden?.();
          }}
          disabled={saving || enviando}
        >
          <ClipboardList className="mr-2 h-4 w-4" />
          Nueva orden de compra
        </GovernedButton>
      ) : null}

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="inset-0 left-0 top-0 flex h-[100dvh] max-h-none w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-3 overflow-hidden rounded-none border-border bg-background p-3 text-foreground sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:max-w-[1120px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:p-6">
          <DialogHeader className="shrink-0 pr-8">
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              {esEdicion ? 'Editar orden de compra' : 'Nueva orden de compra'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Remisión o factura electrónica (uno solo). El concepto queda en el documento.
              {esEdicion
                ? ' Solo editable en Verificación; el consecutivo OC no cambia.'
                : ' El número OC lo genera el servidor al crear; la fecha de creación también.'}
            </DialogDescription>
            {!esEdicion ? (
              <div className="pt-2">
                <input
                  ref={archivoJsonRef}
                  type="file"
                  accept=".xlsx,.json,.txt,application/json,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="hidden"
                  onChange={(event) => void importarOrdenesJson(event)}
                />
                <GovernedButton
                  actionId={INVENTORY_PURCHASE_ACTION_IDS.IMPORT_ORDERS_JSON}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving || enviando || importandoJson}
                  onClick={() => archivoJsonRef.current?.click()}
                >
                  {importandoJson ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <FileJson className="mr-2 h-4 w-4" />
                  )}
                  {importandoJson ? 'Importando...' : 'Cargar órdenes (XLSX / JSON)'}
                </GovernedButton>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="ml-1"
                  disabled={saving || enviando || importandoJson}
                  onClick={() => void descargarPlantilla('xlsx')}
                >
                  <Download className="mr-1 h-4 w-4" />
                  Plantilla XLSX
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saving || enviando || importandoJson}
                  onClick={() => void descargarPlantilla('json')}
                >
                  <Download className="mr-1 h-4 w-4" />
                  Plantilla JSON
                </Button>
                <span className="ml-2 text-xs text-muted-foreground">
                  Se crearán abiertas, con consecutivo y auditoría nuevos.
                </span>
              </div>
            ) : null}
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-inventarioordencompramodal-1" tema="orden de compra" bloques={AYUDA_ORDEN_COMPRA} />

          <div className="min-h-0 w-full flex-1 space-y-4 overflow-x-hidden overflow-y-scroll overscroll-y-contain pr-1 [-webkit-overflow-scrolling:touch] [touch-action:pan-y]">
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Número OC: </span>
            <span className="font-mono font-semibold text-foreground">
              {(ordenEdicion?.numeroOrden ?? siguienteNumeroOrden) || '(consultando consecutivo...)'}
            </span>
            {!esEdicion && siguienteNumeroOrden ? (
              <span className="ml-2 text-xs text-muted-foreground">se confirma al guardar</span>
            ) : esEdicion ? (
              <span className="ml-2 text-xs text-muted-foreground">consecutivo inmutable</span>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label>Número de remisión</Label>
              <Input
                value={numeroRemision}
                onChange={(e) => setNumeroRemision(e.target.value)}
                placeholder="REM-123"
                className="border-input bg-background"
                autoComplete="off"
              />
              <p className="text-[11px] text-muted-foreground">Solo si no usas factura electrónica.</p>
            </div>
            <div className="space-y-2">
              <Label>Número factura electrónico</Label>
              <Input
                value={numeroFacturaElectronico}
                onChange={(e) => setNumeroFacturaElectronico(e.target.value)}
                placeholder="Ej. CUFE / número fiscal"
                className="border-input bg-background"
                autoComplete="off"
              />
              <p className="text-[11px] text-muted-foreground">Solo si no usas remisión.</p>
            </div>
            <div className="space-y-2 sm:col-span-2 lg:col-span-1">
              <Label>Proveedor *</Label>
              <Select value={proveedorId || ''} onValueChange={cambiarProveedor} disabled={esEdicion}>
                <SelectTrigger className="border-input bg-background">
                  <SelectValue placeholder={proveedores.length ? 'Selecciona proveedor' : 'Sin proveedores'} />
                </SelectTrigger>
                <SelectContent className="max-h-72 border-border bg-popover">
                  {proveedores.map((p) => {
                    const id = getProveedorId(p);
                    return id ? (
                      <SelectItem key={id} value={id}>
                        {p.nombre} · NIT {p.nit}
                      </SelectItem>
                    ) : null;
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className={`grid gap-4 ${esEdicion ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
            <div className="space-y-2">
              <Label>Concepto {esEdicion ? '' : '*'}</Label>
              <Textarea
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                placeholder="Ej. Compra de insumos para producción Q2"
                rows={3}
                readOnly={esEdicion}
                className={`border-input bg-background resize-y min-h-[72px] ${esEdicion ? 'cursor-not-allowed bg-muted/40 text-muted-foreground' : ''}`}
              />
              {esEdicion ? (
                <p className="text-[11px] text-muted-foreground">
                  El concepto queda en el documento original y no puede modificarse al editar.
                </p>
              ) : null}
            </div>
            {esEdicion ? (
              <div className="space-y-2">
                <Label>Justificación de este cambio *</Label>
                <Textarea
                  value={justificacion}
                  onChange={(e) => setJustificacion(e.target.value)}
                  placeholder="Describe por qué modificas esta orden (queda guardado en el documento)."
                  rows={3}
                  className="border-input bg-background resize-y min-h-[72px]"
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-base font-medium">Detalle de ítems</Label>
              <Button type="button" className="w-full sm:w-auto" size="sm" variant="outline" onClick={addLine} disabled={saving || enviando}>
                <Plus className="mr-1 h-4 w-4" />
                Agregar línea
              </Button>
            </div>
            <div className="space-y-3 md:hidden">
              {lines.map((line, index) => (
                <article key={line.id} className="min-w-0 rounded-md border border-border bg-card p-3">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">Ítem {index + 1}</p>
                    <Button type="button" variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => removeLine(line.id)}>
                      <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>SKU</Label>
                      <Input
                        value={line.sku}
                        onChange={(e) => {
                          const sku = e.target.value.toUpperCase();
                          updateLine(line.id, { sku });
                          const exacto = productosConSku.find((producto) => String(producto.sku || '').trim().toUpperCase() === sku.trim());
                          if (exacto) asignarProductoALinea(line.id, sku);
                        }}
                        onBlur={(e) => asignarProductoALinea(line.id, e.target.value)}
                        placeholder="Buscar SKU"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Producto</Label>
                      <Input value={line.nombreProducto} onChange={(e) => { updateLine(line.id, { nombreProducto: e.target.value }); asignarProductoPorNombreALinea(line.id, e.target.value); }} placeholder="Nombre del producto" />
                    </div>
                    <div className="space-y-1.5"><Label>Cantidad</Label><Input type="number" min="0" step="any" value={line.cantidad} onChange={(e) => updateLine(line.id, { cantidad: e.target.value })} /></div>
                    <div className="space-y-1.5"><Label>Precio</Label><Input type="number" min="0" step="any" value={line.precioUnitario} onChange={(e) => updateLine(line.id, { precioUnitario: e.target.value })} /></div>
                    <div className="space-y-1.5"><Label>Descuento (COP)</Label><Input type="number" min="0" step={1} value={line.descuento} onChange={(e) => updateLine(line.id, { descuento: e.target.value })} /></div>
                    <div className="space-y-1.5">
                      <Label>Impuesto %</Label>
                      <Input type="number" min="0" step="any" value={line.impuestoPorcentaje} onChange={(e) => editarImpuestoManual(line.id, e.target.value)} />
                      {line.codigoReglaImpuesto ? (
                        <p className="text-[11px] leading-tight text-muted-foreground">{line.codigoReglaImpuesto}</p>
                      ) : String(line.sku || '').trim() ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-auto gap-1 px-0 py-0 text-[11px] font-normal text-muted-foreground hover:text-foreground"
                          onClick={() => { void restaurarTarifaParametrizada(line.id); }}
                          title="Volver a tomar la tarifa de la regla contable parametrizada"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Usar tarifa parametrizada
                        </Button>
                      ) : null}
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Bodega</Label>
                      <Select value={line.bodega || ''} onValueChange={(v) => updateLine(line.id, { bodega: v })}>
                        <SelectTrigger><SelectValue placeholder="Bodega" /></SelectTrigger>
                        <SelectContent className="max-h-60 border-border bg-popover">
                          {bodegasActivas.map((b) => <SelectItem key={String(b._id || b.iud || b.nombre)} value={b.nombre}>{b.nombre}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                    <div><p className="text-xs text-muted-foreground">Subtotal</p><p className="font-medium tabular-nums">{moneyCo(calcSubtotalLinea(line))}</p></div>
                    <div className="text-right"><p className="text-xs text-muted-foreground">Total</p><p className="font-semibold tabular-nums">{moneyCo(calcTotalLinea(line))}</p></div>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden w-full overflow-x-auto rounded-md border border-border md:block">
              <Table className="w-full table-fixed [&_td]:px-2 [&_th]:px-2">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[15%]">SKU</TableHead>
                    <TableHead className="w-[14%]">Nombre producto</TableHead>
                    <TableHead className="w-[7%] text-right">Cant.</TableHead>
                    <TableHead className="w-[9%] text-right">Precio</TableHead>
                    <TableHead className="w-[8%] text-right">Desc. (COP)</TableHead>
                    <TableHead className="w-[8%] text-right">Imp. %</TableHead>
                    <TableHead className="w-[9%] text-right">Subtotal</TableHead>
                    <TableHead className="w-[9%] text-right">Total</TableHead>
                    <TableHead className="w-[16%]">Bodega</TableHead>
                    <TableHead className="w-[5%]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lines.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell className="align-top">
                        <Select value={line.sku || ''} onValueChange={(v) => onSkuChange(line.id, v)}>
                          <SelectTrigger
                            className="h-9 border-input bg-background px-2"
                            title={line.nombreProducto || 'Selecciona un SKU'}
                          >
                            <SelectValue placeholder="SKU" />
                          </SelectTrigger>
                          <SelectContent className="max-h-60 w-72 max-w-[calc(100vw-2rem)] border-border bg-popover">
                            {filtrarProductosParaLinea(line).map((p) => (
                              <SelectItem
                                key={String(p.iud || p._id || p.sku)}
                                value={String(p.sku)}
                                className="group items-start"
                                aria-label={`${p.sku}. ${p.nombre || 'Sin nombre'}`}
                              >
                                <span className="flex min-w-0 flex-col">
                                  <span className="font-medium">{p.sku}</span>
                                  <span className="hidden whitespace-normal pt-0.5 text-xs text-muted-foreground group-hover:block group-focus:block group-data-[highlighted]:block">
                                    Producto: {p.nombre || 'Sin nombre'}
                                  </span>
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          className="mt-1 h-8 border-input bg-background px-2 text-xs"
                          value={line.sku}
                          onChange={(e) => {
                            const sku = e.target.value.toUpperCase();
                            updateLine(line.id, { sku });
                            const coincidenciaExacta = productosConSku.find(
                              (producto) => String(producto.sku || '').trim().toUpperCase() === sku.trim(),
                            );
                            if (coincidenciaExacta) asignarProductoALinea(line.id, sku);
                          }}
                          onBlur={(e) => asignarProductoALinea(line.id, e.target.value)}
                          placeholder="Filtrar SKU o nombre"
                        />
                        {line.sku.trim() ? (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            {filtrarProductosParaLinea(line).length} coincidencia(s). Abre el selector superior.
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="align-top">
                        <Input
                          value={line.nombreProducto}
                          list={`productos-nombre-${line.id}`}
                          onChange={(e) => {
                            const nombreProducto = e.target.value;
                            updateLine(line.id, { nombreProducto });
                            asignarProductoPorNombreALinea(line.id, nombreProducto);
                          }}
                          onBlur={(e) => asignarProductoPorNombreALinea(line.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              asignarProductoPorNombreALinea(line.id, e.currentTarget.value);
                            }
                          }}
                          className="border-input bg-background px-2"
                          placeholder="Buscar nombre"
                        />
                        <datalist id={`productos-nombre-${line.id}`}>
                          {productosConSku.map((producto) => (
                            <option
                              key={String(producto.iud || producto._id || producto.sku)}
                              value={String(producto.nombre || '')}
                            >
                              {String(producto.sku || '')}
                            </option>
                          ))}
                        </datalist>
                      </TableCell>
                      <TableCell className="align-top">
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          className="border-input bg-background px-2 text-right"
                          value={line.cantidad}
                          onChange={(e) => updateLine(line.id, { cantidad: e.target.value })}
                        />
                      </TableCell>
                      <TableCell className="align-top">
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          className="border-input bg-background px-2 text-right"
                          value={line.precioUnitario}
                          onChange={(e) => updateLine(line.id, { precioUnitario: e.target.value })}
                        />
                      </TableCell>
                      <TableCell className="align-top">
                        <Input
                          type="number"
                          min="0"
                          step={1}
                          className="border-input bg-background px-2 text-right"
                          value={line.descuento}
                          onChange={(e) => {
                            // Clamp visible: el descuento nunca supera el bruto de la línea.
                            const { bruto, ajustado } = topeDescuentoLinea(line.cantidad, line.precioUnitario, e.target.value);
                            if (ajustado !== null) {
                              toast.info(`El descuento no puede superar el bruto de la línea (${moneyCo(bruto)}); se ajustó al máximo.`);
                              updateLine(line.id, { descuento: ajustado });
                              return;
                            }
                            updateLine(line.id, { descuento: e.target.value });
                          }}
                        />
                      </TableCell>
                      <TableCell className="align-top">
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          className="border-input bg-background px-2 text-right"
                          value={line.impuestoPorcentaje}
                          onChange={(e) => editarImpuestoManual(line.id, e.target.value)}
                          placeholder="%"
                        />
                        {line.codigoReglaImpuesto ? (
                          <p className="mt-1 text-[11px] leading-tight text-muted-foreground">{line.codigoReglaImpuesto}</p>
                        ) : String(line.sku || '').trim() ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="mt-1 h-auto w-full justify-end gap-1 px-0 py-0 text-[11px] font-normal text-muted-foreground hover:text-foreground"
                            onClick={() => { void restaurarTarifaParametrizada(line.id); }}
                            title="Volver a tomar la tarifa de la regla contable parametrizada"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Usar tarifa parametrizada
                          </Button>
                        ) : null}
                      </TableCell>
                      <TableCell className="align-top text-right text-sm font-medium tabular-nums">
                        {moneyCo(calcSubtotalLinea(line))}
                      </TableCell>
                      <TableCell className="align-top text-right text-sm font-semibold tabular-nums text-foreground">
                        {moneyCo(calcTotalLinea(line))}
                      </TableCell>
                      <TableCell className="align-top">
                        <Select value={line.bodega || ''} onValueChange={(v) => updateLine(line.id, { bodega: v })}>
                          <SelectTrigger className="h-9 border-input bg-background px-2">
                            <SelectValue placeholder="Bodega" />
                          </SelectTrigger>
                          <SelectContent className="max-h-60 border-border bg-popover">
                            {bodegasActivas.map((b) => (
                              <SelectItem
                                key={String(b._id || b.iud || b.nombre)}
                                value={b.nombre}
                              >
                                {b.nombre}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="align-top">
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeLine(line.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {/* Con varias líneas el botón de arriba queda fuera de vista al hacer
                scroll: se repite al pie para seguir agregando sin volver a subir. */}
            {lines.length > 2 ? (
              <div className="flex justify-end">
                <Button type="button" className="w-full sm:w-auto" size="sm" variant="outline" onClick={addLine} disabled={saving || enviando}>
                  <Plus className="mr-1 h-4 w-4" />
                  Agregar línea
                </Button>
              </div>
            ) : null}
            <p className="text-right text-sm font-semibold text-foreground">
              Total orden: <span className="tabular-nums">{moneyCo(totalOrden)}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Subtotal por línea = cantidad × precio. Total por línea = subtotal + impuesto % sobre el subtotal − descuento en pesos.
            </p>
          </div>
          </div>

          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-background pt-3 sm:gap-0">
            <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => onOpenChange(false)} disabled={saving || enviando}>
              Cancelar
            </Button>
            <Button
              type="button"
              className="w-full sm:w-auto"
              onClick={() => void guardar()}
              disabled={saving || enviando}
            >
              <Save className="mr-2 h-4 w-4" />
              {esEdicion ? 'Guardar cambios' : 'Guardar orden'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

}
