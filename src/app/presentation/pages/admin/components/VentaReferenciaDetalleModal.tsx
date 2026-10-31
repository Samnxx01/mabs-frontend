import type { VentaReferenciaAdmin } from '@/app/services/carritoService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Package } from 'lucide-react';

interface Props {
  venta: VentaReferenciaAdmin | null;
  onClose: () => void;
}

export default function VentaReferenciaDetalleModal({ venta, onClose }: Props) {
  const moneda = venta?.moneda || 'COP';
  const dinero = (valor: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda }).format(valor);
  const cliente = venta?.terceroId;
  const items = venta?.detalleVenta?.items || [];
  return (
    <Dialog open={Boolean(venta)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100vw-1rem)] max-w-4xl flex-col overflow-hidden bg-card text-card-foreground">
        <DialogHeader className="shrink-0 pr-8 text-left">
          <DialogTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" />Detalle de venta</DialogTitle>
          <DialogDescription>{venta?.ventaReferencia || venta?.referenciaPago || 'Venta sin consecutivo'}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-4 overflow-auto">
          <div className="grid gap-3 rounded-md border p-3 text-sm sm:grid-cols-2">
            <div><p className="text-muted-foreground">Cliente</p><p className="font-medium">{cliente?.nombreCompleto || cliente?.razonSocial || cliente?.nombre || venta?.auditoriaPagoId?.clienteNombre || 'Sin nombre registrado'}</p><p className="break-all text-xs">{cliente?.correo || cliente?.email || venta?.auditoriaPagoId?.emailCliente}</p></div>
            <div className="flex flex-wrap items-start gap-2"><Badge variant="outline">{venta?.estado}</Badge><Badge variant="outline">{venta?.estadoPago || 'Sin estado de pago'}</Badge><Badge variant="outline">{venta?.kardexAplicado ? 'Kardex aplicado' : 'Kardex pendiente'}</Badge>{venta?.invoiceNumber && <span className="w-full text-xs">Factura: {venta.invoiceNumber}</span>}</div>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <Table className="min-w-[600px]">
              <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead>SKU</TableHead><TableHead className="text-right">Cantidad</TableHead><TableHead className="text-right">Precio unitario</TableHead><TableHead className="text-right">Subtotal</TableHead></TableRow></TableHeader>
              <TableBody>
                {items.length ? items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell><p className="font-medium">{item.nombre}</p>{item.color && <p className="text-xs text-muted-foreground">{item.color}</p>}</TableCell>
                    <TableCell className="font-mono text-xs">{item.sku || '—'}</TableCell>
                    <TableCell className="text-right">{item.cantidad}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">{dinero(item.precioUnitario)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">{dinero(item.subtotal)}</TableCell>
                  </TableRow>
                )) : <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No hay productos guardados en la factura ni en el carrito de esta venta.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap justify-between gap-3 rounded-md bg-muted/40 p-3 text-sm">
            {items.length > 0 && <span>{items.length} producto(s) · {venta?.detalleVenta?.unidades} unidad(es)</span>}
            <div className="ml-auto text-right"><p className="text-muted-foreground">Total de la venta ({moneda})</p><p className="text-lg font-semibold">{dinero(Number(venta?.monto || 0))}</p></div>
          </div>
        </div>
        <div className="flex shrink-0 justify-end"><Button type="button" variant="outline" onClick={onClose}>Cerrar detalle</Button></div>
      </DialogContent>
    </Dialog>
  );
}
