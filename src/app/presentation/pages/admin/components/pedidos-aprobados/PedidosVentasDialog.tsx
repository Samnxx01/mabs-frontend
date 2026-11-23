import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Loader2, Radio, ReceiptText, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { reconectarSocket } from '@/app/socket/socketService';
import { APPROVED_ORDERS_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { formatCOP, formatFecha } from '../../hooks/pedidosAprobadosCarritoTipos';
import { PedidosHelpButton } from './PedidosPartes';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'realtimeConnected' | 'cargarVentasReferencias' | 'reaplicarKardex' | 'reaplicandoId' | 'ventasOpen' | 'setVentasOpen' | 'setVentaDetalleId' | 'ventasActualizadasEn' | 'ventas' | 'ventasTotal' | 'ventasLoading' | 'ventasFiltros' | 'setVentasFiltros'>;

/** Sección de Pedidos aprobados (PedidosVentasDialog); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosVentasDialog({ realtimeConnected, cargarVentasReferencias, reaplicarKardex, reaplicandoId, ventasOpen, setVentasOpen, setVentaDetalleId, ventasActualizadasEn, ventas, ventasTotal, ventasLoading, ventasFiltros, setVentasFiltros }: Props) {
  return (
      <Dialog open={ventasOpen} onOpenChange={(open) => { setVentasOpen(open); if (!open) setVentaDetalleId(null); }}>
        <DialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col overflow-hidden bg-card p-3 text-card-foreground sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-5 lg:w-[min(1180px,calc(100vw-3rem))]">
          <DialogHeader className="shrink-0 pr-8 text-left">
            <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-start min-[420px]:justify-between">
              <DialogTitle className="flex min-w-0 items-center gap-2 text-base sm:text-lg">
                <ReceiptText className="h-5 w-5 shrink-0 text-primary" /> Ventas referenciadas
              </DialogTitle>
              <PedidosHelpButton
                id="ayuda-ventas-referenciadas"
                actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_REFERENCED_SALES}
                title="Ventas referenciadas"
                description="Relaciona cada venta con su referencia de pago y el estado reportado por la pasarela."
                items={['Busca por venta, referencia o transacción.', 'Consulta el cliente, estado de venta, estado del pago y monto.', 'La tabla se desplaza horizontalmente en pantallas pequeñas.']}
              />
            </div>
          </DialogHeader>
          <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_14rem_auto]">
            <Input
              className="w-full min-w-0"
              value={ventasFiltros.q}
              onChange={(event) => setVentasFiltros((prev) => ({ ...prev, q: event.target.value }))}
              placeholder="Venta, referencia de pago, transacción..."
              onKeyDown={(event) => event.key === 'Enter' && void cargarVentasReferencias()}
            />
            <select
              className="h-10 w-full min-w-0 rounded-md border border-input bg-card px-3 text-sm text-card-foreground"
              value={ventasFiltros.estado}
              onChange={(event) => {
                const next = { ...ventasFiltros, estado: event.target.value };
                setVentasFiltros(next);
                void cargarVentasReferencias(next);
              }}
            >
              <option value="">Todos los estados</option>
              {['PENDIENTE', 'CONFIRMADO', 'CANCELADO'].map((estado) => <option key={estado}>{estado}</option>)}
            </select>
            <Button className="h-10 w-full md:w-auto" type="button" onClick={() => void cargarVentasReferencias()} disabled={ventasLoading}>
              {ventasLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Consultar
            </Button>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">{ventasTotal} registro(s) encontrados</p>
            <Button type="button" variant="outline" size="sm" onClick={() => { if (!realtimeConnected) reconectarSocket(); }}
              className={realtimeConnected ? 'border-emerald-500 text-emerald-700' : 'border-amber-500 text-amber-700'}>
              <Radio className={'mr-2 h-4 w-4 ' + (realtimeConnected ? 'animate-pulse' : '')} />
              {realtimeConnected ? 'En tiempo real' : 'Sin conexion: reconectar'}
            </Button>
            <span className="text-xs text-muted-foreground" role="status">
              {ventasActualizadasEn ? 'Actualizado: ' + ventasActualizadasEn.toLocaleTimeString('es-CO', { timeZone: 'America/Bogota' }) : 'Sin actualizar'}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-md border border-border bg-card">
            <Table className="min-w-[980px]">
              <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
                <TableRow>
                  <TableHead>Fecha</TableHead><TableHead>Venta</TableHead><TableHead>Referencia pago</TableHead>
                  <TableHead>Transacción</TableHead><TableHead>Cliente</TableHead><TableHead>Estado</TableHead>
                  <TableHead>Pago</TableHead><TableHead>Kardex / factura</TableHead><TableHead className="text-right">Monto</TableHead><TableHead>Detalle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ventasLoading ? (
                  <TableRow><TableCell colSpan={10} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>
                ) : ventas.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="py-10 text-center text-muted-foreground">No hay ventas referenciadas para los filtros seleccionados.</TableCell></TableRow>
                ) : ventas.map((venta) => {
                  const clienteNombre = venta.terceroId?.nombreCompleto || venta.terceroId?.razonSocial || venta.terceroId?.nombre || venta.auditoriaPagoId?.clienteNombre || '—';
                  const clienteCorreo = venta.terceroId?.correo || venta.terceroId?.email || venta.auditoriaPagoId?.emailCliente || '';
                  return (
                    <TableRow key={venta.id}>
                      <TableCell className="whitespace-nowrap">{formatFecha(venta.confirmadaEn || venta.createdAt)}</TableCell>
                      <TableCell className="max-w-56"><div className="break-words font-medium">{venta.ventaReferencia || 'Pendiente de consecutivo'}</div><div className="break-all font-mono text-xs text-muted-foreground">{venta.id}</div></TableCell>
                      <TableCell className="max-w-52 break-all font-mono text-xs">{venta.referenciaPago || '—'}</TableCell>
                      <TableCell className="max-w-52 break-all font-mono text-xs" title={venta.transactionId || ''}>{venta.transactionId || '—'}</TableCell>
                      <TableCell><div>{clienteNombre}</div><div className="text-xs text-muted-foreground">{clienteCorreo}</div></TableCell>
                      <TableCell><Badge variant={venta.estado === 'CONFIRMADO' ? 'default' : 'outline'}>{venta.estado}</Badge></TableCell>
                      <TableCell><Badge variant={venta.estadoPago === 'APPROVED' ? 'default' : 'outline'}>{venta.estadoPago || '—'}</Badge></TableCell>
                      <TableCell>
                        {venta.kardexAplicado ? <Badge variant="outline">Kardex aplicado</Badge> : <Badge variant="outline">Kardex pendiente</Badge>}
                        {venta.invoiceNumber && <p className="text-xs">{venta.invoiceNumber}</p>}
                        {venta.puedeReaplicarKardex && venta.carritoId && (
                          <Button type="button" variant="outline" size="sm" disabled={reaplicandoId !== null}
                            onClick={() => void reaplicarKardex(venta.carritoId!)}>
                              {reaplicandoId === venta.carritoId ? <><Loader2 className="mr-1 h-4 w-4 animate-spin" />Aplicando...</> : 'Reaplicar kardex'}
                          </Button>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">{formatCOP(Number(venta.monto || 0))}</TableCell>
                      <TableCell>
                        <Button type="button" variant="outline" size="sm" className="whitespace-nowrap" onClick={() => setVentaDetalleId(venta.id)} aria-label={`Visualizar venta ${venta.ventaReferencia || venta.id}`}>
                          <Eye className="mr-1 h-4 w-4" />Visualizar venta
                        </Button>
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
