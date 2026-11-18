type Props = {
  subtotalSinIvaDirecto: boolean;
  ivaIncluido: boolean;
  baseGravable: number;
  subtotalBruto: number;
  descuentoProductos: number;
  totalDescuentoCodigo: number;
  detalleImpuestos: Array<{ codigo: string; nombre?: string; tarifa?: number; valor?: number }>;
  totalFinal: number;
};

export default function CheckoutDesglosePrecio({ subtotalSinIvaDirecto, ivaIncluido, baseGravable, subtotalBruto, descuentoProductos, totalDescuentoCodigo, detalleImpuestos, totalFinal }: Props) {
  return (
    <div className="space-y-2 text-sm [&>div]:gap-3 [&>div>span:first-child]:min-w-0 [&>div>span:first-child]:break-words [&>div>span:last-child]:shrink-0 [&>div>span:last-child]:whitespace-nowrap [&>div>span:last-child]:tabular-nums">
                <div className="flex justify-between">
                  <span>{subtotalSinIvaDirecto ? 'Subtotal (sin IVA)' : ivaIncluido ? 'Subtotal bruto (IVA incluido)' : 'Subtotal bruto'}</span>
                  <span>${(subtotalSinIvaDirecto ? baseGravable : subtotalBruto).toLocaleString('es-CO')}</span>
                </div>
                {descuentoProductos > 0 && <div className="flex justify-between"><span>Descuentos de productos</span><span>- ${descuentoProductos.toLocaleString('es-CO')}</span></div>}
                {totalDescuentoCodigo > 0 && <div className="flex justify-between"><span>Descuento por código</span><span>- ${totalDescuentoCodigo.toLocaleString('es-CO')}</span></div>}
                {!subtotalSinIvaDirecto && <div className="flex justify-between"><span>Base gravable</span><span>${baseGravable.toLocaleString('es-CO')}</span></div>}
                {detalleImpuestos.length > 0 ? detalleImpuestos.map((impuesto) => (
                  <div key={impuesto.codigo} className="flex justify-between">
                    <span>{impuesto.nombre || impuesto.codigo} ({Number(impuesto.tarifa || 0).toLocaleString('es-CO')}%)</span>
                    <span>+ ${Number(impuesto.valor || 0).toLocaleString('es-CO')}</span>
                  </div>
                )) : <div className="flex justify-between"><span>IVA</span><span>No aplica ($0)</span></div>}
                <div className="flex justify-between font-bold text-base pt-1">
                  <span>Total</span>
                  <span className="text-primary">${totalFinal.toLocaleString('es-CO')}</span>
                </div>
              </div>
  );
}
