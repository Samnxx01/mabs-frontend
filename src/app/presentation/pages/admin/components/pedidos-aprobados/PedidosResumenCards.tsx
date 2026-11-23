import { CircleDollarSign, Package } from 'lucide-react';
import { formatCOP } from '../../hooks/pedidosAprobadosCarritoTipos';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'total' | 'totalVentasAprobadas' | 'totalVentasSinImpuestos' | 'totalImpuestosVentas' | 'comisionWompi' | 'monedaVentas'>;

/** Sección de Pedidos aprobados (PedidosResumenCards); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosResumenCards({ total, totalVentasAprobadas, totalVentasSinImpuestos, totalImpuestosVentas, comisionWompi, monedaVentas }: Props) {
  return (
      <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleDollarSign className="h-4 w-4 text-primary" />
            Ventas con impuestos
          </div>
          <div className="mt-2 text-2xl font-bold" aria-live="polite">
            {monedaVentas.toUpperCase() === 'COP' ? formatCOP(totalVentasAprobadas) : `${totalVentasAprobadas.toLocaleString('es-CO')} ${monedaVentas}`}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Total facturado, incluidos IVA y demás impuestos: {formatCOP(totalImpuestosVentas)} en impuestos.</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleDollarSign className="h-4 w-4 text-primary" />
            Ventas sin impuestos
          </div>
          <div className="mt-2 text-2xl font-bold" aria-live="polite">
            {monedaVentas.toUpperCase() === 'COP' ? formatCOP(totalVentasSinImpuestos) : `${totalVentasSinImpuestos.toLocaleString('es-CO')} ${monedaVentas}`}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Ingreso comercial neto antes de IVA y reglas contables del filtro actual.</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleDollarSign className="h-4 w-4 text-primary" />
            Comisión Wompi estimada
          </div>
          <div className="mt-2 text-2xl font-bold" aria-live="polite">
            {formatCOP(comisionWompi.descuentoTotal)}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Comisión: {formatCOP(comisionWompi.comisionBase)} · IVA sobre comisión: {formatCOP(comisionWompi.ivaComision)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Neto estimado después de Wompi: {formatCOP(comisionWompi.netoEstimado)}</p>
        </div>        <div className="rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Package className="h-4 w-4 text-primary" /> Pedidos aprobados
          </div>
          <div className="mt-2 text-2xl font-bold">{total.toLocaleString('es-CO')}</div>
          <p className="mt-1 text-xs text-muted-foreground">Facturas confirmadas encontradas.</p>
        </div>
      </section>
  );
}
