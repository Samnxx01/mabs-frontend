import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ban, ChevronDown, ChevronRight, Download, Eye, Loader2, Mail, MapPin, ReceiptText, Truck, User } from 'lucide-react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { APPROVED_ORDERS_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { formatCOP, formatFecha, formatPorcentaje } from '../../hooks/pedidosAprobadosCarritoTipos';
import { PedidosFacturaElectronicaBoton } from './PedidosFacturaElectronicaDialog';
import { etiquetaEstadoDian, etiquetaMedioPago } from '@/app/services/carrito/facturaElectronicaEtiquetas';
import { estadoAnulacion, etiquetaAnulada } from '@/app/utils/carrito/anulacionFactura';
import { seleccionable } from '@/app/utils/carrito/facturacionMasiva';
import type { FacturacionMasivaEstado } from '../../hooks/useFacturacionMasiva';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'visualizarFactura' | 'descargarFactura' | 'actualizarEstadoPedido' | 'toggleExpand' | 'procesarFacturaElectronica' | 'abrirAnulacion' | 'reenviarCorreoFactura' | 'pedidos' | 'errorPedidos' | 'loading' | 'qAplicada' | 'expandidos' | 'facturasElectronicasEnCurso' | 'correosFacturaEnCurso' | 'facturaLoadingId' | 'estadosPedido' | 'estadosEnCurso'> & { facturacionMasiva: FacturacionMasivaEstado };

/** Sección de Pedidos aprobados (PedidosTabla); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosTabla({ facturacionMasiva, abrirAnulacion, visualizarFactura, descargarFactura, actualizarEstadoPedido, toggleExpand, procesarFacturaElectronica, reenviarCorreoFactura, pedidos, errorPedidos, loading, qAplicada, expandidos, facturasElectronicasEnCurso, correosFacturaEnCurso, facturaLoadingId, estadosPedido, estadosEnCurso }: Props) {
  const { seleccionados, totalSeleccionables, progreso, alternar, alternarTodos } = facturacionMasiva;
  return (
      <div className="overflow-x-auto rounded-lg border border-border bg-card text-card-foreground shadow-sm">
        <Table className="min-w-[1120px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Seleccionar todos los pedidos de la página"
                  checked={seleccionados.size === 0 ? false : seleccionados.size === totalSeleccionables ? true : 'indeterminate'}
                  disabled={!totalSeleccionables || progreso !== null}
                  onCheckedChange={alternarTodos}
                />
              </TableHead>
              <TableHead className="w-10" />
              <TableHead>Factura</TableHead>
              <TableHead>Referencia</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Factura a</TableHead>
              <TableHead>Dirección de entrega</TableHead>
              <TableHead className="text-right">Cant. total</TableHead>
              <TableHead className="text-right">Margen sin impuestos</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Factura</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && pedidos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="py-12 text-center text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando pedidos" /></TableCell>
              </TableRow>
            ) : pedidos.length === 0 && errorPedidos ? (
              <TableRow>
                <TableCell colSpan={11} role="alert" className="py-12 text-center text-destructive">
                  {errorPedidos}
                </TableCell>
              </TableRow>
            ) : pedidos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="py-12 text-center text-muted-foreground">
                  No hay pedidos aprobados{qAplicada ? ` para "${qAplicada}"` : ''}.
                </TableCell>
              </TableRow>
            ) : (
              pedidos.map((pedido) => {
                const abierto = expandidos.has(pedido.id);
                return (
                  <React.Fragment key={pedido.id}>
                    <TableRow className="hover:bg-muted/40">
                      <TableCell>
                        <Checkbox
                          aria-label={`Seleccionar ${pedido.invoiceNumber || 'pedido'}`}
                          checked={seleccionados.has(pedido.id)}
                          disabled={!seleccionable(pedido) || progreso !== null}
                          onCheckedChange={() => alternar(pedido.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <GovernedButton
                          actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_DETAIL}
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => toggleExpand(pedido.id)}
                          aria-label={abierto ? 'Ocultar detalle' : 'Ver detalle'}
                        >
                          {abierto ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </GovernedButton>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <div className="font-semibold text-primary">
                          {pedido.invoiceNumber || '—'}
                        </div>
                        {etiquetaAnulada(pedido) ? (
                          <Badge variant="destructive" className="mt-1 text-[10px] px-1.5 py-0" title={etiquetaAnulada(pedido)?.titulo}>
                            {etiquetaAnulada(pedido)?.texto}
                          </Badge>
                        ) : pedido.invoiceEstado && (
                          <Badge variant="default" className="mt-1 text-[10px] px-1.5 py-0">
                            {pedido.invoiceEstado}
                          </Badge>
                        )}
                        {pedido.seguimiento?.estadoActual && (
                          <div className="mt-1">
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0"
                              style={{ borderColor: pedido.seguimiento.estadoActual.color, color: pedido.seguimiento.estadoActual.color }}
                            >
                              {pedido.seguimiento.estadoActual.nombre}
                            </Badge>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <div>{pedido.ventaReferencia || '—'}</div>
                        {pedido.referenciaPago && (
                          <div className="text-muted-foreground mt-0.5">{pedido.referenciaPago}</div>
                        )}
                        {pedido.transactionId && (
                          <div className="text-muted-foreground mt-0.5 truncate max-w-[140px]" title={pedido.transactionId}>
                            TX: {pedido.transactionId.slice(0, 12)}…
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm whitespace-nowrap">
                        {formatFecha(pedido.fechaPedido)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <User className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{pedido.facturacion.nombre}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {pedido.facturacion.tipoDocumento}{' '}
                              {pedido.facturacion.numeroDocumento}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {pedido.facturacion.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                           <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                          <div className="min-w-[180px] max-w-[260px]">
                            <p className="text-sm font-medium break-words">
                              {pedido.facturacion.direccion || 'Sin nomenclatura registrada'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {[pedido.facturacion.ciudad, pedido.facturacion.departamento].filter(Boolean).join(', ') || '—'}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {pedido.cantidadTotalUnidades}
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <div className="font-semibold text-foreground">
                          {formatCOP(pedido.resumenMargen?.margenTotal ?? 0)}
                        </div>
                        <div className="text-xs font-medium text-foreground">
                          {formatPorcentaje(pedido.resumenMargen?.margenPorcentaje)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-primary">
                        {formatCOP(pedido.total)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <GovernedButton
                          actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_INVOICE}
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          title="Visualizar factura"
                          disabled={facturaLoadingId === pedido.id || !pedido.transactionId}
                          onClick={() => void visualizarFactura(pedido)}
                        >
                          {facturaLoadingId === pedido.id
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : <Eye className="h-4 w-4" />}
                        </GovernedButton>{' '}
                        <GovernedButton
                          actionId={APPROVED_ORDERS_ACTION_IDS.DOWNLOAD_INVOICE}
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          title="Descargar factura"
                          disabled={facturaLoadingId === pedido.id || !pedido.transactionId}
                          onClick={() => void descargarFactura(pedido)}
                        >
                          <Download className="h-4 w-4" />
                        </GovernedButton>
                      </TableCell>
                    </TableRow>
                    {abierto && (
                      <TableRow className="bg-muted/20">
                        <TableCell colSpan={11} className="p-0">
                          <div className="px-6 py-4 space-y-3">
                            <div className="flex flex-wrap gap-4 text-sm rounded-md border bg-background/80 px-4 py-3">
                              <div>
                                <span className="text-muted-foreground">ID factura: </span>
                                <span className="font-mono text-xs">{pedido.invoiceId || '—'}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Nº factura: </span>
                                <span className="font-medium">{pedido.invoiceNumber || '—'}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Estado invoice: </span>
                                <span className="font-medium">{pedido.invoiceEstado || '—'}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Costo (kardex): </span>
                                <span className="font-medium">
                                  {formatCOP(pedido.resumenMargen?.costoTotal ?? 0)}
                                </span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Venta sin impuestos: </span>
                                <span className="font-medium">
                                  {formatCOP(pedido.resumenMargen?.ventaItemsTotal ?? 0)}
                                </span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Margen: </span>
                                <span className="font-semibold text-foreground">
                                  {formatCOP(pedido.resumenMargen?.margenTotal ?? 0)}{' '}
                                  <span className="text-foreground">
                                    ({formatPorcentaje(pedido.resumenMargen?.margenPorcentaje)})
                                  </span>
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-3 rounded-md border border-border bg-background/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                  <Truck className="h-4 w-4 text-primary" /> Seguimiento visible para el cliente
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  Cada cambio queda registrado con fecha y usuario y se sincroniza en tiempo real.
                                </p>
                                {(() => {
                                  const historial = pedido.seguimiento?.historial || [];
                                  const noti = historial[historial.length - 1]?.notificacionCorreo;
                                  if (!noti) return <p className="mt-1 text-xs text-muted-foreground">Correo del último estado: pendiente o sin registro.</p>;
                                  const detalle = noti.estado === 'ENVIADO'
                                    ? `enviado a ${noti.destinatario}`
                                    : noti.estado === 'OMITIDO'
                                      ? `omitido (${noti.error || 'sin destinatario válido'})`
                                      : `falló (${noti.error || 'error desconocido'})`;
                                  return (
                                    <p className={`mt-1 text-xs ${noti.estado === 'ENVIADO' ? 'text-muted-foreground' : 'text-destructive'}`}>
                                      Correo del último estado: {detalle}
                                    </p>
                                  );
                                })()}
                              </div>
                              <select
                                className="h-10 min-w-56 rounded-md border border-input bg-card px-3 text-sm text-card-foreground"
                                value={pedido.seguimiento?.estadoActual?.codigo || 'APROBADO'}
                                disabled={estadosEnCurso.has(pedido.id)}
                                onChange={(event) => void actualizarEstadoPedido(pedido, event.target.value)}
                              >
                                {estadosPedido.filter((estado) => estado.activo).map((estado) => (
                                  <option key={estado.codigo} value={estado.codigo}>{estado.orden}. {estado.nombre}</option>
                                ))}
                              </select>
                            </div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Productos, precios y kardex
                            </p>
                            <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Producto</TableHead>
                                  <TableHead>SKU</TableHead>
                                  <TableHead className="text-right">Cant.</TableHead>
                                  <TableHead className="text-right">Precio SKU</TableHead>
                                  <TableHead className="text-right">Precio relación</TableHead>
                                  <TableHead className="text-right">Precio antes de descuentos</TableHead>
                                  <TableHead className="text-right">Costo salida Kardex</TableHead>
                                  <TableHead className="text-right">Margen</TableHead>
                                  <TableHead className="text-right">Stock kardex</TableHead>
                                  <TableHead className="text-right">Subtotal comercial</TableHead><TableHead className="text-right">Base sin impuestos</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {pedido.items.map((item, idx) => (
                                  <TableRow key={`${pedido.id}-${idx}`}>
                                    <TableCell>{item.nombre}</TableCell>
                                    <TableCell className="font-mono text-xs whitespace-nowrap">
                                      {item.skuOrigen || item.sku || '—'}
                                    </TableCell>
                                    <TableCell className="text-right">{item.cantidad}</TableCell>
                                    <TableCell className="text-right whitespace-nowrap">
                                      {formatCOP(item.precioSkuOrigen)}
                                    </TableCell>
                                    <TableCell className="text-right whitespace-nowrap">
                                      {formatCOP(item.precioVentaRelacion)}
                                    </TableCell>
                                    <TableCell className="text-right whitespace-nowrap">
                                      {formatCOP(item.precioVentaCobrado)}
                                    </TableCell>
                                    <TableCell className="text-right whitespace-nowrap">
                                      <div>{formatCOP(item.costoUnitarioMovimiento || item.costoUnitarioSku)}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {item.costoFuente === 'INVENTARIO_MOVIMIENTOS'
                                          ? `${item.movimientosKardex} movimiento(s)`
                                          : 'Saldo actual (respaldo)'}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right whitespace-nowrap">
                                      <div className="font-semibold text-foreground">
                                        {formatCOP(item.margenTotal)}
                                      </div>
                                      <div className="text-xs font-medium text-foreground">
                                        {formatCOP(item.margenUnitario)} / ud ·{' '}
                                        {formatPorcentaje(item.margenPorcentaje)}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                      {item.stockActualKardex != null
                                        ? item.stockActualKardex.toLocaleString('es-CO')
                                        : '—'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      {formatCOP(item.subtotal)}
                                    </TableCell>
                                    {/* La base viene del backend; un snapshot antiguo sin base no se inventa. */}
                                    <TableCell className="text-right">
                                      {item.baseImponible != null ? formatCOP(item.baseImponible) : "—"}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <p className="text-xs text-muted-foreground">
                                Dirección: {pedido.facturacion.direccion || '—'} · Tel:{' '}
                                {pedido.facturacion.telefono || '—'}
                                {(pedido.kardexSalidasRegistradas ?? 0) > 0 ? (
                                  <> · Kardex: {pedido.kardexSalidasRegistradas} salida(s) registrada(s)</>
                                ) : null}
                              </p>
                              <div className="flex flex-wrap items-center justify-end gap-2">
                              {estadoAnulacion(pedido).visible ? (
                                <Button type="button" variant="outline" size="sm" className="mr-auto border-destructive/50 text-destructive"
                                  title={estadoAnulacion(pedido).requiereNotaCredito ? 'Transmitida a la DIAN: requiere nota crédito' : 'Anular en el sistema y reversar kardex'}
                                  onClick={() => abrirAnulacion(pedido)}><Ban className="mr-1 h-4 w-4" />Anular factura</Button>
                              ) : null}
                              {pedido.facturaElectronica ? (
                                <Badge
                                  variant="outline"
                                  className="text-xs"
                                  title={`DIAN: ${pedido.facturaElectronica.estadoTransmision} · ${pedido.facturaElectronica.medioPagoEtiqueta || 'NO_IDENTIFICADO'}`}
                                >
                                  DIAN: {etiquetaEstadoDian(pedido.facturaElectronica.estadoTransmision)} · {etiquetaMedioPago(pedido.facturaElectronica.medioPagoEtiqueta)}
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs">Documento electronico pendiente</Badge>
                              )}
                              {/* Reconstruir requiere una accion explicita; transmitir sigue siendo una accion separada. */}
                              {pedido.facturaElectronica && ['NOT_REQUESTED', 'FAILED', 'REJECTED'].includes(String(pedido.facturaElectronica.estadoTransmision || '').toUpperCase()) ? (
                                <Button type="button" variant="outline" size="sm" disabled={facturasElectronicasEnCurso.has(pedido.id)}
                                  onClick={() => void procesarFacturaElectronica(pedido, true)}>Reconstruir con configuracion DIAN</Button>
                              ) : null}
                              {pedido.facturaElectronica ? <PedidosFacturaElectronicaBoton pedido={pedido} /> : null}
                              {!['PENDING', 'SENT', 'ACCEPTED'].includes(String(pedido.facturaElectronica?.estadoTransmision || '').toUpperCase()) ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={facturasElectronicasEnCurso.has(pedido.id)}
                                  onClick={() => void procesarFacturaElectronica(pedido)}
                                >
                                  {facturasElectronicasEnCurso.has(pedido.id) ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <ReceiptText className="h-4 w-4 mr-1" />}
                                  {pedido.facturaElectronica ? 'Transmitir DIAN' : 'Construir factura electronica'}
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={correosFacturaEnCurso.has(pedido.id)}
                                onClick={() => void reenviarCorreoFactura(pedido)}
                                title={String(pedido.facturaElectronica?.estadoTransmision || '').toUpperCase() === 'ACCEPTED'
                                  ? 'Reenvía la factura interna y la factura electrónica validada.'
                                  : 'Reenvía la factura interna; la electrónica se adjuntará cuando esté validada.'}
                              >
                                {correosFacturaEnCurso.has(pedido.id) ? (
                                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                ) : (
                                  <Mail className="h-4 w-4 mr-1" />
                                )}
                                {String(pedido.facturaElectronica?.estadoTransmision || '').toUpperCase() === 'ACCEPTED'
                                  ? 'Reenviar interna + electrónica'
                                  : 'Reenviar factura interna'}
                              </Button>
                              <Badge variant="outline" className="text-xs">
                                {pedido.kardexAplicado ? 'Kardex aplicado en la venta' : 'Kardex pendiente; gestionar en Ventas referenciadas'}
                              </Badge>
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
  );
}
