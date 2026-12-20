import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type PipelineBVentaDetalle } from '@/app/services/pipelineBComisionService';
import { formatDate, formatPesos } from '../hooks/dashboardPipelineBComisionTipos';

const Dato = ({ titulo, valor }: { titulo: string; valor: React.ReactNode }): React.ReactElement => (
  <div>
    <dt className="text-xs uppercase tracking-wide text-foreground/70">{titulo}</dt>
    <dd className="break-all text-sm font-medium text-foreground">{valor || '—'}</dd>
  </div>
);

/**
 * Ojo de cada venta confirmada: muestra en un modal todos sus datos (referencias, referidor,
 * comprador facturado, líneas y reparto). Solo presentación: la venta ya viene cargada en el tablero.
 */
export default function PipelineBVentaDetalleModal({ venta }: {
  venta: PipelineBVentaDetalle;
}): React.ReactElement {
  const [abierto, setAbierto] = useState(false);
  const referencia = venta.referenciaPago || venta.ventaReferencia || 'Sin referencia';
  const lineas = [...(venta.lineasConRegla ?? []), ...(venta.lineasSinRegla ?? [])].filter(Boolean);
  const facturado = lineas.find((linea) => linea.terceroFacturado)?.terceroFacturado;
  const pesos = (valor?: number) => formatPesos(valor ?? 0, venta.moneda);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 w-8 p-0"
        title="Ver datos de la venta"
        aria-label={`Ver datos de la venta ${referencia}`}
        onClick={() => setAbierto(true)}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent
          className="sm:max-w-4xl"
          ayuda={<p>Datos de la venta confirmada: referencias, referidor, comprador facturado, productos y reparto. «Potencial» es lo que daría la regla; «Materializada» es lo que ya tiene voucher.</p>}
        >
          <DialogHeader>
            <DialogTitle>Venta {referencia}</DialogTitle>
            <DialogDescription>Información registrada del pago confirmado y su comisión.</DialogDescription>
          </DialogHeader>

          <dl className="grid gap-3 rounded-lg border border-slate-200 bg-muted/40 p-3 sm:grid-cols-3">
            <Dato titulo="Referencia de pago" valor={venta.referenciaPago} />
            <Dato titulo="Referencia de venta" valor={venta.ventaReferencia} />
            <Dato titulo="Confirmada" valor={formatDate(venta.confirmadaEn ?? null)} />
            <Dato titulo="Monto de la venta" valor={pesos(venta.montoVenta)} />
            <Dato titulo="Referidor" valor={venta.generadorVenta?.correo || venta.generadorVenta?.id} />
            <Dato titulo="Nombre del referidor" valor={venta.generadorVenta?.nombre} />
            <Dato titulo="Facturado a" valor={facturado?.nombre} />
            <Dato titulo="Documento" valor={[facturado?.tipoDocumento, facturado?.documento].filter(Boolean).join(' ')} />
            <Dato titulo="Correo de facturación" valor={facturado?.correo} />
            <Dato titulo="Distribución" valor={venta.distribucion?.codigo} />
            <Dato titulo="Aprobación" valor={venta.aprobacion?.estado} />
            <Dato titulo="Id de la comisión" valor={venta.comisionId} />
          </dl>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Cant.</TableHead>
                  <TableHead className="text-right">Precio unit.</TableHead>
                  <TableHead className="text-right">Cobrado</TableHead>
                  <TableHead className="text-right">Base regla</TableHead>
                  <TableHead>Reparto por generación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineas.map((linea, indice) => (
                  <TableRow key={`${linea.productoId || 'linea'}-${indice}`}>
                    <TableCell>
                      <div className="font-medium">{linea.nombre || '—'}</div>
                      <div className="text-xs">{linea.sku || linea.productoId || '—'}</div>
                    </TableCell>
                    <TableCell className="text-right">{linea.cantidad}</TableCell>
                    <TableCell className="text-right">{pesos(linea.precioUnitario)}</TableCell>
                    <TableCell className="text-right">{pesos(linea.subtotalCobrado)}</TableCell>
                    <TableCell className="text-right">{linea.aplicaComision ? pesos(linea.baseComisionable) : '—'}</TableCell>
                    <TableCell className="text-xs">
                      {linea.aplicaComision
                        ? (linea.desgloseArbolPorGen ?? []).map((fila) => (
                          <div key={fila.gen}>Gen {fila.gen} ({fila.percent}%): {pesos(fila.monto)}</div>
                        ))
                        : linea.motivoSinRegla || 'Sin regla'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-foreground">
            <Badge variant="outline">Cobrado: {pesos(venta.totales?.montoCobrado)}</Badge>
            <Badge variant="outline">Potencial: {pesos(venta.totales?.comisionPotencial)}</Badge>
            <Badge variant="outline">Materializada: {pesos(venta.totales?.comisionMaterializada)}</Badge>
            {venta.reencolamiento ? <Badge variant="outline">Reencolamientos: {venta.reencolamiento.total}</Badge> : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
