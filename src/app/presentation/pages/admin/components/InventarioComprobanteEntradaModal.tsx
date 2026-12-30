import { subtotalRecepcionItem } from '@/app/services/inventario/desgloseCompra';
import { formatDateTimeCo, moneyCo, nombreProductoRecepcion } from '@/app/services/inventario/comprobanteEntradaImpresion';
import {
  estadoComprobanteEntradaBadgeClass,
  labelEstadoComprobanteEntrada,
} from '@/app/presentation/pages/admin/utils/estadoComprobanteEntradaUi';
import { textoUsuarioAuditoria } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import type { RecepcionOrdenCompraResponse } from '@/app/services/inventarioService';
import type { DocumentoSoporte } from '@/app/types/inventarioProductosPresentacion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow } from '@/components/ui/table';
import type { PrintDocumentFooterConfig } from '@/lib/print/printDocument';
import { Ban,CheckCircle2,FileText,Loader2 } from 'lucide-react';
import React from 'react';
import InventarioReporteKardexEntrada from './InventarioReporteKardexEntrada';
import { useInventarioComprobanteEntradaModal } from './hooks/useInventarioComprobanteEntradaModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_COMPROBANTE_ENTRADA, AYUDA_ANULAR_COMPROBANTE_ENTRADA } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';
export type { DocumentoSoporte } from '@/app/types/inventarioProductosPresentacion';

export type ComprobanteEntradaPrintFooterConfig = PrintDocumentFooterConfig;

export type InventarioComprobanteEntradaModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: RecepcionOrdenCompraResponse | null;
  documentoSoporte?: DocumentoSoporte | null;
  nombreCorporativo?: string;
  /** true = compras con recepción automática: al confirmar sí registra kardex. false = solo aprueba comprobante (subproceso manual). */
  recepcionAutomatica?: boolean;
  /** Pie de página del PDF/imprimible. Si no se envía, se arma uno por defecto al imprimir. */
  printFooter?: ComprobanteEntradaPrintFooterConfig | null;
  onConfirmed?: (data: RecepcionOrdenCompraResponse) => void;
};

export default function InventarioComprobanteEntradaModal({
  open,
  onOpenChange,
  data,
  documentoSoporte = null,
  nombreCorporativo,
  recepcionAutomatica = false,
  printFooter,
  onConfirmed,
}: InventarioComprobanteEntradaModalProps): React.ReactElement {
  const {
    confirmando,
    anulando,
    anulacionOpen,
    setAnulacionOpen,
    justificacionAnulacion,
    setJustificacionAnulacion,
    dataUi,
    orden,
    comprobanteContable,
    pendienteConfirmacion,
    mostrarConfirmar,
    mostrarAnular,
    total,
    resumen,
    reporteKardex,
    kardexRegistrado,
    confirmarComprobante,
    anularComprobante,
    imprimirComprobante,
  } = useInventarioComprobanteEntradaModal({ open, data, documentoSoporte, nombreCorporativo, recepcionAutomatica, printFooter, onConfirmed });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[980px] overflow-y-auto border-border bg-background p-3 text-foreground sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6">
        <DialogHeader className="space-y-1">
          <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              {kardexRegistrado ? 'Comprobante de entrada · Kardex registrado' : 'Comprobante de entrada'}
            </DialogTitle>
            {mostrarConfirmar ? (
              <Button type="button" size="sm" onClick={() => void confirmarComprobante()} disabled={confirmando}>
                {confirmando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                Confirmar comprobante
              </Button>
            ) : null}
          </div>
          <DialogDescription className="sr-only">
            Detalle del comprobante de entrada físico vinculado a la orden de compra.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventariocomprobanteentradamodal-1" tema="comprobante de entrada" bloques={AYUDA_COMPROBANTE_ENTRADA} />

        {!dataUi || !orden ? (
          <div className="rounded-md border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            No hay información de comprobante.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid min-w-0 gap-3 rounded-md border border-border bg-muted/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Recepción</p>
                <p className="font-mono text-sm font-semibold text-foreground">{dataUi.recepcion.numeroRecepcion}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Orden compra</p>
                <p className="font-mono text-sm font-semibold text-foreground">{orden.numeroOrden}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Estado OC</p>
                <Badge variant="outline" className="mt-1">
                  {orden.estado}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Estado comprobante</p>
                <Badge
                  variant="outline"
                  className={`mt-1 ${estadoComprobanteEntradaBadgeClass(dataUi.recepcion.estado || 'APROBADA')}`}
                >
                  {labelEstadoComprobanteEntrada(dataUi.recepcion.estado || 'APROBADA')}
                </Badge>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Comprobante de entrada (documento soporte)</p>
                <p className="text-sm text-foreground">
                  {documentoSoporte?.tipo?.trim() ? documentoSoporte.tipo : '—'} {documentoSoporte?.numero?.trim() ? `· ${documentoSoporte.numero}` : ''}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Creado: {formatDateTimeCo(dataUi.recepcion.createdAt)}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Comprobante contable (secuencia propia)</p>
                <p className="break-all font-mono text-sm font-semibold text-foreground">
                  {comprobanteContable?.numero
                    ? `${comprobanteContable.tipo || 'COMPROBANTE_ENTRADA'} · ${comprobanteContable.numero}`
                    : pendienteConfirmacion ? 'Se asigna al confirmar' : '—'}
                </p>
                {comprobanteContable?.confirmadoEn ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Confirmado: {formatDateTimeCo(comprobanteContable.confirmadoEn)}
                  </p>
                ) : null}
                {comprobanteContable?.usuario ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ejecutado por: {textoUsuarioAuditoria({ usuario: comprobanteContable.usuario })}
                  </p>
                ) : null}
                {pendienteConfirmacion ? (
                  <p className="mt-1 rounded-sm bg-warning/10 px-2 py-1 text-xs text-foreground dark:bg-warning/15 dark:text-foreground">
                    {recepcionAutomatica
                      ? 'Al confirmar se aprueba el comprobante de entrada, se genera el comprobante contable (COMPROBANTE_ENTRADA) y se registra el kardex.'
                      : 'Al confirmar se aprueba el comprobante de entrada y se genera el comprobante contable (COMPROBANTE_ENTRADA). El kardex físico se registra después en Movimientos.'}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <p className="text-xs text-muted-foreground">Proveedor</p>
                <p className="break-words text-sm text-foreground">{orden.proveedor?.nombre}</p>
                <p className="break-words text-xs text-muted-foreground">NIT {orden.proveedor?.nit}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">Detalle recibido (comprobante físico)</p>
                <p className="text-sm font-semibold text-foreground">
                  Total: <span className="tabular-nums">{moneyCo(total)}</span>
                </p>
              </div>
              <div className="space-y-3 md:hidden">
                {dataUi.recepcion.items.map((it, idx) => {
                  const subtotal = subtotalRecepcionItem(it, orden?.items);
                  return (
                    <article key={`${it.sku}-${it.bodega}-${idx}`} className="rounded-md border border-border bg-card p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0"><p className="break-words text-sm font-medium text-foreground">{nombreProductoRecepcion(it.sku, orden?.items)}</p><p className="text-xs text-muted-foreground">{it.bodega}</p><p className="text-xs text-muted-foreground">{orden?.proveedor?.nombre || 'Proveedor no identificado'}</p></div>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">{it.sku}</span>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        <div><dt className="text-muted-foreground">Cant. recibida</dt><dd className="tabular-nums text-foreground">{Number(it.cantidadRecibida ?? 0)}</dd></div>
                        <div><dt className="text-muted-foreground">Costo unitario</dt><dd className="tabular-nums text-foreground">{moneyCo(Number(it.costoUnitario ?? 0))}</dd></div>
                        <div className="col-span-2 border-t border-border pt-2"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-semibold tabular-nums text-foreground">{moneyCo(subtotal)}</dd></div>
                      </dl>
                    </article>
                  );
                })}
              </div>
              <div className="hidden overflow-x-auto rounded-md border border-border md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto / SKU</TableHead>
                      <TableHead>Proveedor</TableHead>
                      <TableHead>Bodega</TableHead>
                      <TableHead className="text-right">Cant. recibida</TableHead>
                      <TableHead className="text-right">Costo unit.</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dataUi.recepcion.items.map((it, idx) => {
                      const subtotal = subtotalRecepcionItem(it, orden?.items);
                      return (
                        <TableRow key={`${it.sku}-${it.bodega}-${idx}`}>
                          <TableCell><span className="block text-sm font-medium">{nombreProductoRecepcion(it.sku, orden?.items)}</span><span className="block font-mono text-xs text-muted-foreground">{it.sku}</span></TableCell>
                          <TableCell><span className="block text-sm">{orden?.proveedor?.nombre || 'Proveedor no identificado'}</span>{orden?.proveedor?.nit ? <span className="block text-xs text-muted-foreground">NIT {orden.proveedor.nit}</span> : null}</TableCell>
                          <TableCell className="text-sm text-foreground">{it.bodega}</TableCell>
                          <TableCell className="text-right tabular-nums">{Number(it.cantidadRecibida ?? 0)}</TableCell>
                          <TableCell className="text-right tabular-nums">{moneyCo(Number(it.costoUnitario ?? 0))}</TableCell>
                          <TableCell className="text-right tabular-nums font-medium">{moneyCo(subtotal)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className="ml-auto grid w-full gap-2 rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground sm:max-w-sm">
                <div className="flex justify-between gap-4"><span>Subtotal bruto</span><span className="tabular-nums">{moneyCo(resumen.subtotalBruto)}</span></div>
                <div className="flex justify-between gap-4"><span>Descuento</span><span className="tabular-nums">- {moneyCo(resumen.descuento)}</span></div>
                <div className="flex justify-between gap-4"><span>Base gravable</span><span className="tabular-nums">{moneyCo(resumen.baseGravable)}</span></div>
                <div className="flex justify-between gap-4"><span>IVA según tarifa</span><span className="tabular-nums">+ {moneyCo(resumen.iva)}</span></div>
                <div className="flex justify-between gap-4 border-t border-border pt-2 font-semibold"><span>Total recibido</span><span className="tabular-nums">{moneyCo(resumen.total)}</span></div>
              </div>
            </div>

            {reporteKardex.length > 0 ? (
              <InventarioReporteKardexEntrada lineas={reporteKardex} />
            ) : kardexRegistrado && !pendienteConfirmacion ? (
              <div className="rounded-md border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                Kardex confirmado. Recargue el comprobante para ver el detalle de inventarioMovimiento e inventarioSaldo.
              </div>
            ) : null}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {mostrarAnular ? (
            <Button type="button" className="w-full sm:w-auto" variant="destructive" onClick={() => setAnulacionOpen(true)} disabled={confirmando || anulando}>
              <Ban className="mr-2 h-4 w-4" /> Anular comprobante
            </Button>
          ) : null}
          <Button type="button" className="w-full sm:w-auto" variant="outline" onClick={() => onOpenChange(false)} disabled={confirmando}>
            Cerrar
          </Button>
          <Button
            type="button"
            className="w-full sm:w-auto"
            variant="outline"
            onClick={imprimirComprobante}
            disabled={!dataUi || confirmando}
          >
            Imprimir / PDF
          </Button>
        </DialogFooter>
        <Dialog open={anulacionOpen} onOpenChange={setAnulacionOpen}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-md border-border bg-background text-foreground">
            <DialogHeader>
              <DialogTitle>Anular comprobante de entrada</DialogTitle>
              <DialogDescription>
                Indique la justificacion. Si existen movimientos de kardex se crearán reversiones independientes; si no existen, solo cambia el estado.
              </DialogDescription>
            </DialogHeader>
            <AyudaFlujo id="btn-ayuda-inventariocomprobanteentradamodal-2" tema="anular comprobante de entrada" bloques={AYUDA_ANULAR_COMPROBANTE_ENTRADA} />
            <textarea
              value={justificacionAnulacion}
              onChange={(event) => setJustificacionAnulacion(event.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Motivo de la anulacion"
              className="w-full resize-y rounded-md border border-border bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAnulacionOpen(false)} disabled={anulando}>Cancelar</Button>
              <Button type="button" variant="destructive" onClick={() => void anularComprobante()} disabled={anulando || justificacionAnulacion.trim().length < 5}>
                {anulando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Ban className="mr-2 h-4 w-4" />}
                Confirmar anulacion
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}
