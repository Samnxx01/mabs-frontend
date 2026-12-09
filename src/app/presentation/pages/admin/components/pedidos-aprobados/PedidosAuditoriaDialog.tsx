import { toast } from 'react-toastify';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Braces, ClipboardList, Copy, Loader2, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { APPROVED_ORDERS_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { ESTADOS_AUDITORIA_PRODUCTO, formatCOP, formatFecha } from '../../hooks/pedidosAprobadosCarritoTipos';
import { PedidosHelpButton } from './PedidosPartes';
import PedidosPagination from '../PedidosPagination';
import { PedidosWompiResponseDialog } from './PedidosWompiResponseDialog';
import { useWompiResponseAuditoria } from '../../hooks/useWompiResponseAuditoria';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'cargarAuditorias' | 'auditoriaOpen' | 'setAuditoriaOpen' | 'auditorias' | 'auditoriaTotal' | 'auditoriaLoading' | 'auditoriaFiltros' | 'setAuditoriaFiltros' | 'auditoriaPagina' | 'auditoriaTamano'>;

/** Sección de Pedidos aprobados (PedidosAuditoriaDialog); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosAuditoriaDialog({ cargarAuditorias, auditoriaOpen, setAuditoriaOpen, auditorias, auditoriaTotal, auditoriaLoading, auditoriaFiltros, setAuditoriaFiltros, auditoriaPagina, auditoriaTamano }: Props) {
  const wompi = useWompiResponseAuditoria();
  return (
      <>
      <Dialog open={auditoriaOpen} onOpenChange={setAuditoriaOpen}>
        <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1rem)] max-w-6xl flex-col overflow-hidden bg-card p-4 text-card-foreground sm:w-[95vw] sm:p-6">
          <DialogHeader className="pr-8">
            <div className="flex items-start justify-between gap-3">
              <DialogTitle className="flex min-w-0 items-center gap-2 text-base sm:text-lg">
                <ClipboardList className="h-5 w-5 shrink-0 text-primary" /> Auditoría de pagos de productos
              </DialogTitle>
              <PedidosHelpButton
                id="ayuda-auditoria-pagos-productos"
                actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_PAYMENT_AUDIT}
                title="Auditoría de pagos"
                description="Revisa las validaciones de las transacciones de productos y su estado de procesamiento."
                items={['Combina texto, estado y fechas para limitar los resultados.', 'Procesado indica si el pago aprobado ya fue aplicado al pedido.', 'Limpiar restablece los campos y Filtrar ejecuta la consulta.']}
              />
            </div>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              className="sm:col-span-2 lg:col-span-2" value={auditoriaFiltros.q}
              onChange={(e) => setAuditoriaFiltros((prev) => ({ ...prev, q: e.target.value }))}
              placeholder="Referencia, transacción, correo, documento..."
            />
            <select
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-card-foreground"
              value={auditoriaFiltros.estado}
              onChange={(e) => setAuditoriaFiltros((prev) => ({ ...prev, estado: e.target.value }))}
            >
              <option value="">Todos los estados</option>
              {ESTADOS_AUDITORIA_PRODUCTO.map(({ valor, etiqueta }) => <option key={valor} value={valor}>{etiqueta}</option>)}
            </select>
            <Input type="date" value={auditoriaFiltros.fechaDesde} onChange={(e) => setAuditoriaFiltros((prev) => ({ ...prev, fechaDesde: e.target.value }))} />
            <Input type="date" value={auditoriaFiltros.fechaHasta} onChange={(e) => setAuditoriaFiltros((prev) => ({ ...prev, fechaHasta: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {auditoriaTotal} registro(s) encontrados
              {(() => {
                const sinSincronizar = auditorias.filter((audit) => audit.estado === 'APPROVED' && !audit.procesado).length;
                return sinSincronizar > 0
                  ? <span className="ml-2 font-medium text-destructive">· {sinSincronizar} aprobada(s) sin sincronizar en esta página</span>
                  : null;
              })()}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button type="button" variant="outline" onClick={() => {
                setAuditoriaFiltros({ q: '', estado: '', fechaDesde: '', fechaHasta: '' });
              }}>Limpiar</Button>
              <Button type="button" onClick={() => void cargarAuditorias({ pagina: 1 })} disabled={auditoriaLoading}>
                {auditoriaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                Filtrar
              </Button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-card">
            <Table className="min-w-[1000px]">
              <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
                <TableRow>
                  <TableHead>Fecha</TableHead><TableHead>Referencia personalizada Wompi</TableHead><TableHead>Transacción</TableHead>
                  <TableHead>Cliente</TableHead><TableHead>Estado</TableHead><TableHead>Procesado</TableHead>
                  <TableHead className="text-right">Monto</TableHead><TableHead className="text-center">Respuesta Wompi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditoriaLoading ? (
                  <TableRow><TableCell colSpan={8} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>
                ) : auditorias.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No hay auditorías para los filtros seleccionados.</TableCell></TableRow>
                ) : auditorias.map((audit) => (
                  <TableRow key={audit._id || audit.iud || audit.referenciaPersonalizada}>
                    <TableCell className="whitespace-nowrap">{formatFecha(audit.fechaActualizacion || audit.fechaCreacion)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="break-all font-mono text-xs font-medium">{audit.referenciaPersonalizada || '—'}</span>
                        {audit.referenciaPersonalizada && <Button
                          type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0"
                          aria-label="Copiar referencia personalizada Wompi" title="Copiar referencia personalizada Wompi"
                          onClick={() => {
                            void navigator.clipboard.writeText(audit.referenciaPersonalizada)
                              .then(() => toast.success('Referencia copiada'))
                              .catch(() => toast.error('No se pudo copiar la referencia'));
                          }}
                        ><Copy className="h-3.5 w-3.5" /></Button>}
                      </div>
                      {audit.referencia && audit.referencia !== audit.referenciaPersonalizada &&
                        <div className="break-all text-xs text-muted-foreground">Referencia adicional: {audit.referencia}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="break-all font-mono text-xs" title={audit.transactionId || ''}>{audit.transactionId || '—'}</span>
                        {audit.transactionId && <Button
                          type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0"
                          aria-label="Copiar código de la transacción" title="Copiar código de la transacción"
                          onClick={() => {
                            void navigator.clipboard.writeText(String(audit.transactionId))
                              .then(() => toast.success('Transacción copiada'))
                              .catch(() => toast.error('No se pudo copiar la transacción'));
                          }}
                        ><Copy className="h-3.5 w-3.5" /></Button>}
                      </div>
                    </TableCell>
                    <TableCell><div>{audit.clienteNombre || '—'}</div><div className="text-xs text-muted-foreground">{audit.emailCliente}</div><div className="text-xs text-muted-foreground">{audit.clienteDocumento || ''}</div></TableCell>
                    <TableCell>
                      <Badge variant={audit.estado === 'APPROVED' ? 'default' : audit.estado === 'ERROR' ? 'destructive' : 'outline'}>{audit.estado}</Badge>
                      {audit.detalleConciliacion && <div className="mt-1 max-w-64 text-xs text-destructive">{audit.detalleConciliacion}</div>}
                    </TableCell>
                    <TableCell>
                      {audit.estado === 'APPROVED' && !audit.procesado
                        ? <Badge variant="destructive" title="Aprobada en Wompi pero aún no aplicada al pedido">Sin sincronizar</Badge>
                        : (audit.procesado ? 'Sí' : 'No')}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">{formatCOP(audit.monto || 0)}</TableCell>
                    <TableCell className="text-center">
                      <Button
                        type="button" variant="outline" size="sm" disabled={!(audit._id || audit.iud)}
                        aria-label="Ver respuesta de Wompi" title="Ver respuesta de Wompi"
                        onClick={() => void wompi.abrir(String(audit._id || audit.iud))}
                      ><Braces className="mr-1 h-4 w-4" />Ver</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PedidosPagination
            pagina={auditoriaPagina} tamanoPagina={auditoriaTamano} total={auditoriaTotal} filas={auditorias.length} cargando={auditoriaLoading}
            onPaginaChange={(pagina) => void cargarAuditorias({ pagina })}
            onTamanoChange={(tamano) => void cargarAuditorias({ pagina: 1, tamano })}
            etiqueta="auditorias"
          />
        </DialogContent>
      </Dialog>
      <PedidosWompiResponseDialog abierto={wompi.abierto} cargando={wompi.cargando} error={wompi.error} detalle={wompi.detalle} json={wompi.json} resumen={wompi.resumen} cerrar={wompi.cerrar} />
      </>
  );
}
