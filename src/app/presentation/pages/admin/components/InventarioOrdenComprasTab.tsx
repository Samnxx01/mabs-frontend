import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { AlertTriangle, FileText, Pencil, Percent, Settings2, ShoppingCart, Trash2 } from 'lucide-react';
import { isGovernedPathConfigured } from '@/app/services/governedNavigation';
import { GovernedButton, INVENTORY_PURCHASE_ACTION_IDS, ParameterizedActionBar, resolveOrdenCompraRowAllowedIds } from '@/app/presentation/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import InventarioOrdenCompraModal from './InventarioOrdenCompraModal';
import InventarioOrdenCompraDetallesModal from './InventarioOrdenCompraDetallesModal';
import InventarioEstadoOrdenCompraConfigModal from './InventarioEstadoOrdenCompraConfigModal';
import { labelEstadoOrdenCompra } from '@/app/presentation/pages/admin/utils/estadoOrdenCompraUi';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import InventarioComprobanteEntradaModal from './InventarioComprobanteEntradaModal';
import InventarioComprobanteEntradaParamModal from './InventarioComprobanteEntradaParamModal';
import InventarioProveedorModal from './InventarioProveedorModal';
import ReglasContablesModal from './ReglasContablesModal';
import { useInventarioOrdenComprasTab } from './hooks/useInventarioOrdenComprasTab';
import { InventarioOrdenComprasTabProps } from './hooks/inventarioOrdenComprasTabTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_DESACTIVAR_PROVEEDOR, AYUDA_ELIMINAR_ORDEN_COMPRA } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

export default function InventarioOrdenComprasTab(props: InventarioOrdenComprasTabProps): React.ReactElement {
  const { proveedorModalOpen, ordenCompraModalOpen, saving, ordenesCompra = [], bodegas = [], productosSku = [], ordenEdicion, setProveedorModalOpen, onOrdenCompraModalChange, abrirNuevaOrdenCompra, onOrdenCreada, refreshStockYKardex, esTenantSuperAdmin = false, config = null, nombreCorporativo, onIrAParametrizacionReglas } = props;
  const {
    moneyFmt,
    sumSubtotalOrdenCompra,
    recepcionAutomatica,
    ordenesUi,
    ordenesTabla,
    totalPaginasOrdenes,
    totalOrdenes,
    paginaOrdenesActual,
    ordenesVisibles,
    proveedoresUi,
    abrirComprobanteEntrada,
    actualizarOrdenEnEstado,
    guardarProveedor,
    confirmarEliminarProveedor,
    cerrarEliminarOrden,
    confirmarEliminarOrden,
    ordenCompraRowActionCatalog,
    eliminacionForzadaTenant,
    ordenEliminar,
    motivoEliminar,
    setMotivoEliminar,
    eliminando,
    ordenDetalles,
    setOrdenDetalles,
    detallesOpen,
    setDetallesOpen,
    comprobanteOpen,
    setComprobanteOpen,
    comprobanteData,
    setComprobanteData,
    comprobanteParamOpen,
    setComprobanteParamOpen,
    comprobanteDoc,
    setComprobanteDoc,
    estadosOrdenOpen,
    setEstadosOrdenOpen,
    reglasContablesOpen,
    setReglasContablesOpen,
    irAReglasContables,
    estadosOrden,
    setEstadosOrden,
    localOrdenes,
    setLocalOrdenes,
    proveedorEdicion,
    setProveedorEdicion,
    proveedorEliminar,
    setProveedorEliminar,
    procesandoProveedor,
    skuBusqueda,
    setSkuBusqueda,
    buscandoSku,
    setPaginaOrdenes,
  } = useInventarioOrdenComprasTab(props);

  return (
    <div className="space-y-4">
      {!recepcionAutomatica ? (
        <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="space-y-1">
            <p className="font-medium">Flujo en 3 pasos (recepción manual)</p>
            <ol className="list-decimal space-y-0.5 pl-4 text-muted-foreground">
              <li>
                <span className="text-foreground">Nueva orden de compra</span> → queda en{' '}
                <span className="font-medium text-foreground">VERIFICACION</span>.
              </li>
              <li>
                <span className="text-foreground">Detalles → Confirmar orden</span> →{' '}
                <span className="font-medium text-foreground">CONFIRMADO</span> y comprobante contable.
              </li>
              <li>
                <span className="text-foreground">Comprobante entrada</span> → mercancía y kardex físico.
              </li>
            </ol>
          </div>
        </div>
      ) : null}
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <ShoppingCart className="h-5 w-5 text-primary" />
                Orden/compras
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Ordenes de compra, recepciones y conciliacion. Usa el catalogo de proveedores al preparar cada OC.
              </CardDescription>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <GovernedButton
                actionId={INVENTORY_PURCHASE_ACTION_IDS.MANAGE_ORDER_STATUSES}
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={saving || eliminando}
                onClick={() => setEstadosOrdenOpen(true)}
              >
                <Settings2 className="mr-2 h-4 w-4" />
                Estados OC
              </GovernedButton>
              <GovernedButton
                actionId={INVENTORY_PURCHASE_ACTION_IDS.CREATE_RECEIPT}
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={saving || eliminando}
                onClick={abrirComprobanteEntrada}
              >
                <FileText className="mr-2 h-4 w-4" />
                Comprobante entrada
              </GovernedButton>
              <GovernedButton
                actionId={INVENTORY_PURCHASE_ACTION_IDS.MANAGE_ACCOUNTING_RULES}
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={saving || eliminando}
                onClick={() => setReglasContablesOpen(true)}
              >
                <Percent className="mr-2 h-4 w-4" />
                Reglas contables
              </GovernedButton>
              <InventarioProveedorModal
                open={proveedorModalOpen}
                saving={saving || procesandoProveedor}
                onOpenChange={(open) => {
                  setProveedorModalOpen(open);
                  if (!open) setProveedorEdicion(null);
                }}
                onSubmit={guardarProveedor}
                showTrigger
                triggerActionId={INVENTORY_PURCHASE_ACTION_IDS.CREATE_PROVIDER}
                triggerClassName="shrink-0"
                proveedor={proveedorEdicion}
              />
              <InventarioOrdenCompraModal
                open={ordenCompraModalOpen}
                saving={saving}
                onOpenChange={onOrdenCompraModalChange}
                proveedores={proveedoresUi}
                bodegas={bodegas}
                productos={productosSku}
                ordenEdicion={ordenEdicion}
                recepcionAutomatica={recepcionAutomatica}
                ambitosReglaImpuesto={config?.compras?.ambitosReglaImpuesto}
                onCreated={(orden) => {
                  if (!orden) return;
                  const id = getOrdenCompraId(orden);
                  const esEdicion = localOrdenes.some((oc) => getOrdenCompraId(oc) === id)
                    || ordenesCompra.some((oc) => getOrdenCompraId(oc) === id);
                  if (esEdicion) {
                    actualizarOrdenEnEstado(orden);
                  } else {
                    setLocalOrdenes((prev) => [orden, ...prev]);
                    onOrdenCreada?.(orden);
                  }
                }}
                onAntesNuevaOrden={abrirNuevaOrdenCompra}
                showTrigger
                triggerActionId={INVENTORY_PURCHASE_ACTION_IDS.CREATE_ORDER}
                triggerClassName="shrink-0"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-foreground">Ordenes de compra recientes</p>
              <Input
                value={skuBusqueda}
                onChange={(e) => setSkuBusqueda(e.target.value)}
                placeholder="Buscar orden por SKU…"
                aria-label="Buscar orden de compra por SKU"
                className="h-8 w-64 text-sm"
              />
            </div>
            {ordenesTabla.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {skuBusqueda.trim()
                  ? (buscandoSku ? <Precarga variante="linea" mensaje="Buscando" /> : `Ninguna orden contiene el SKU «${skuBusqueda.trim()}».`)
                  : 'No hay ordenes registradas. Usa «Nueva orden de compra» para crear la primera.'}
              </p>
            ) : (
              <div className="overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numero OC</TableHead>
                      <TableHead>Remision</TableHead>
                      <TableHead>Factura electrónica</TableHead>
                      <TableHead>Proveedor</TableHead>
                      <TableHead className="text-right">Items</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="w-[140px] text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordenesVisibles.map((oc) => (
                        <TableRow key={getOrdenCompraId(oc)}>
                          <TableCell className="font-medium text-foreground">{oc.numeroOrden}</TableCell>
                          <TableCell>{oc.numeroRemision || '-'}</TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm" title={oc.numeroFacturaElectronico || ''}>
                            {oc.numeroFacturaElectronico?.trim() || '—'}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-foreground">{oc.proveedor?.nombre}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">NIT {oc.proveedor?.nit}</span>
                          </TableCell>
                          <TableCell className="text-right">{oc.items?.length ?? 0}</TableCell>
                          <TableCell className="text-right tabular-nums">{moneyFmt.format(sumSubtotalOrdenCompra(oc))}</TableCell>
                          <TableCell>
                            <Badge variant="outline" title={oc.estado}>
                              {labelEstadoOrdenCompra(oc.estado, estadosOrden)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <ParameterizedActionBar
                              catalog={ordenCompraRowActionCatalog}
                              allowedIds={resolveOrdenCompraRowAllowedIds(oc, { esTenantSuperAdmin, estadosOrden })}
                              context={oc}
                              globalDisabled={saving || eliminando}
                            />
                          </TableCell>
                        </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex flex-col gap-2 border-t border-border px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-muted-foreground">
                    {totalOrdenes} orden(es) · Página {paginaOrdenesActual} de {totalPaginasOrdenes}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={paginaOrdenesActual <= 1}
                      onClick={() => setPaginaOrdenes(Math.max(1, paginaOrdenesActual - 1))}
                    >
                      Anterior
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={paginaOrdenesActual >= totalPaginasOrdenes}
                      onClick={() => setPaginaOrdenes(Math.min(totalPaginasOrdenes, paginaOrdenesActual + 1))}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Proveedores registrados</p>
            {proveedoresUi.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aun no hay proveedores. Pulsa «Nuevo proveedor» para dar de alta el primero.</p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-auto rounded-md border border-border bg-muted/30 p-3">
                {proveedoresUi.map((proveedor) => (
                  <div key={proveedor._id || proveedor.iud || proveedor.nit} className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium text-foreground">{proveedor.nombre}</p>
                      <div className="flex shrink-0 items-center gap-1">
                        <GovernedButton
                          actionId={INVENTORY_PURCHASE_ACTION_IDS.EDIT_PROVIDER}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 px-2"
                          disabled={saving || procesandoProveedor}
                          onClick={() => {
                            setProveedorEdicion(proveedor);
                            setProveedorModalOpen(true);
                          }}
                          aria-label={`Editar proveedor ${proveedor.nombre}`}
                        >
                          <Pencil className="mr-1 h-3.5 w-3.5" />
                          Editar
                        </GovernedButton>
                        <GovernedButton
                          actionId={INVENTORY_PURCHASE_ACTION_IDS.DEACTIVATE_PROVIDER}
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="h-8 px-2"
                          disabled={saving || procesandoProveedor}
                          onClick={() => setProveedorEliminar(proveedor)}
                          aria-label={`Desactivar proveedor ${proveedor.nombre}`}
                        >
                          <Trash2 className="mr-1 h-3.5 w-3.5" />
                          Desactivar
                        </GovernedButton>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">NIT {proveedor.nit}</p>
                    {(proveedor.tipoProveedorNombre || (typeof proveedor.tipoProveedorId === 'object' ? proveedor.tipoProveedorId?.nombre : undefined)) ? (
                      <p className="mt-1 text-xs text-primary">
                        {proveedor.tipoProveedorNombre || (typeof proveedor.tipoProveedorId === 'object' ? proveedor.tipoProveedorId?.nombre : undefined)}
                      </p>
                    ) : null}
                    {(proveedor.correo || proveedor.telefono) ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[proveedor.correo, proveedor.telefono].filter(Boolean).join(' · ')}
                      </p>
                    ) : null}
                    {(proveedor.ciudadNombre || proveedor.departamentoNombre || proveedor.paisNombre) ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[proveedor.ciudadNombre, proveedor.departamentoNombre, proveedor.paisNombre].filter(Boolean).join(', ')}
                      </p>
                    ) : null}
                    {proveedor.direccion ? (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{proveedor.direccion}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={Boolean(proveedorEliminar)} onOpenChange={(open) => {
        if (!open && !procesandoProveedor) setProveedorEliminar(null);
      }}>
        <DialogContent className="max-w-md border-border bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Desactivar proveedor
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              El proveedor dejará de aparecer en el catálogo y no podrá seleccionarse en nuevas órdenes de compra.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-inventarioordencomprastab-1" tema="desactivar proveedor" bloques={AYUDA_DESACTIVAR_PROVEEDOR} />
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
            <span className="font-medium text-foreground">{proveedorEliminar?.nombre}</span>
            <span className="block text-muted-foreground">NIT {proveedorEliminar?.nit}</span>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" disabled={procesandoProveedor} onClick={() => setProveedorEliminar(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" disabled={procesandoProveedor} onClick={() => void confirmarEliminarProveedor()}>
              <Trash2 className="mr-2 h-4 w-4" />
              {procesandoProveedor ? 'Desactivando...' : 'Desactivar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(ordenEliminar)} onOpenChange={(open) => {
        if (!open) cerrarEliminarOrden();
      }}>
        <DialogContent className="max-w-md border-border bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Eliminar orden de compra
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {eliminacionForzadaTenant
                ? 'Caso omiso tenant: se eliminara la orden y quedara una auditoria con observacion, fecha, hora, usuario e IP.'
                : 'Solo se eliminan ordenes en verificacion y sin comprobantes de entrada asociados.'}
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-inventarioordencomprastab-2" tema="eliminar orden de compra" bloques={AYUDA_ELIMINAR_ORDEN_COMPRA} />

          <div className="space-y-3">
            <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
              <span className="text-muted-foreground">Orden: </span>
              <span className="font-mono font-semibold text-foreground">{ordenEliminar?.numeroOrden}</span>
            </div>
            <div className="space-y-2">
              <Label>Motivo de eliminacion *</Label>
              <Textarea
                value={motivoEliminar}
                onChange={(event) => setMotivoEliminar(event.target.value)}
                placeholder="Describe por que eliminas esta orden."
                rows={4}
                className="border-input bg-background"
                disabled={eliminando}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={cerrarEliminarOrden} disabled={eliminando}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void confirmarEliminarOrden()}
              disabled={eliminando || !motivoEliminar.trim()}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {eliminando
                ? 'Eliminando...'
                : eliminacionForzadaTenant
                  ? 'Confirmar caso omiso'
                  : 'Eliminar orden'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InventarioEstadoOrdenCompraConfigModal
        open={estadosOrdenOpen}
        onOpenChange={setEstadosOrdenOpen}
        onSaved={(saved) => setEstadosOrden(saved)}
      />

      <ReglasContablesModal
        open={reglasContablesOpen}
        onOpenChange={setReglasContablesOpen}
        saving={saving}
        modoResumen
        onIrACompleta={
          onIrAParametrizacionReglas || isGovernedPathConfigured('reglasContablesCompleta')
            ? irAReglasContables
            : undefined
        }
      />

      <InventarioOrdenCompraDetallesModal
        open={detallesOpen}
        orden={ordenDetalles}
        estadosOrden={estadosOrden}
        onOpenChange={(open) => {
          setDetallesOpen(open);
          if (!open) setOrdenDetalles(null);
        }}
        onOrdenActualizada={(actualizada) => {
          setOrdenDetalles(actualizada);
          actualizarOrdenEnEstado(actualizada);
        }}
      />

      <InventarioComprobanteEntradaModal
        open={comprobanteOpen}
        data={comprobanteData}
        documentoSoporte={comprobanteDoc}
        nombreCorporativo={nombreCorporativo}
        recepcionAutomatica={recepcionAutomatica}
        onConfirmed={(confirmed) => {
          setComprobanteData(confirmed);
          setComprobanteDoc({
            tipo: confirmed.recepcion?.documentoSoporte?.tipo || comprobanteDoc?.tipo || '',
            numero: confirmed.recepcion?.documentoSoporte?.numero || comprobanteDoc?.numero || '',
          });
          // Actualizar la orden en lista sin refetch
          if (confirmed.orden) actualizarOrdenEnEstado(confirmed.orden);
          // Solo stock y kardex cambiaron — refrescar en background
          void refreshStockYKardex?.();
        }}
        onOpenChange={(open) => {
          setComprobanteOpen(open);
          if (!open) {
            setComprobanteData(null);
            setComprobanteDoc(null);
          }
        }}
      />

      <InventarioComprobanteEntradaParamModal
        open={comprobanteParamOpen}
        saving={saving || eliminando}
        ordenesCompra={ordenesUi}
        recepcionAutomatica={config?.compras?.recepcionAutomatica === true}
        onOpenChange={setComprobanteParamOpen}
        onPreview={({ data, documentoSoporte }) => {
          setComprobanteData(data);
          setComprobanteDoc(documentoSoporte);
          setComprobanteOpen(true);
          setComprobanteParamOpen(false);
        }}
      />
    </div>
  );

}
