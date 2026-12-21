import { Badge } from '@/components/ui/badge';
import type { NodoReferido } from '@/app/services/referidos/redComisionesTipos';
import { dinero, fecha } from '@/app/utils/formatoComisionesRed';
import { usePaginaRed } from '@/app/hooks/referidos/usePaginaRed';
import PaginacionRed from './PaginacionRed';

/** Importes de una persona de la red y las comisiones que salieron de sus compras. Lo comparten la lista y el mapa. */
export default function DetalleNodoReferido({ nodo, nombre }: { nodo: NodoReferido; nombre: string }) {
  const vouchers = nodo.vouchersHistoricos || [];
  const paginaVouchers = usePaginaRed(vouchers);
  return <>
    {nodo.comisionesCompra && <div className="grid gap-2 rounded-lg bg-muted/30 p-3 text-xs sm:grid-cols-2">
      <p>Generado por sus compras: <strong>{dinero(nodo.comisionesCompra.totalGenerado || 0)}</strong></p>
      <p>Ganado por {nodo.usuario.correo || nombre} al referir: <strong>{dinero(nodo.ganadoComoReferidor || 0)}</strong></p>
      <p>Total generado en esta rama: <strong>{dinero(nodo.comisionesRama?.totalGenerado || 0)}</strong></p>
      <p>Tu comisión acumulada en esta rama: <strong>{dinero(nodo.comisionesRama?.totalPropio || 0)}</strong></p>
    </div>}
    {vouchers.length > 0 && (
      <div className="space-y-2">
        {paginaVouchers.items.map((voucher, indice) => (
          <div
            key={voucher._id || voucher.iud || `${nodo.usuario.id}-${indice}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/70 p-3"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Badge variant={voucher.status === 'pagado' ? 'default' : 'secondary'}>
                {voucher.status || 'pendiente'}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Compra de {nodo.usuario.correo || nombre} · {fecha(voucher.fecha)}
              </span>
              <span className="text-xs text-muted-foreground">
                Beneficiario: {typeof voucher.usuarioId === 'object' ? voucher.usuarioId.correo || voucher.usuarioId.nombre_cliente || voucher.usuarioId.nombre : 'No disponible'}
                {' · '}Nivel de comisión {typeof voucher.commissionLevel === 'object' && voucher.commissionLevel ? voucher.commissionLevel.GeneracionLevel ?? 'sin confirmar' : 'sin confirmar'}
                {typeof voucher.commissionLevel === 'object' && voucher.commissionLevel?.porcentaje != null ? ` · ${Number(voucher.commissionLevel.porcentaje) * 100}%` : ''}
              </span>
            </div>
            <span className="text-sm font-semibold">{dinero(Number(voucher.montoGanado || 0))}</span>
          </div>
        ))}
        <PaginacionRed {...paginaVouchers} nombre="Comisiones" />
      </div>
    )}
    {!vouchers.length && (
      <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
        No hay comisiones guardadas por estas compras. Revisa la conciliación para conocer el motivo.
      </p>
    )}
  </>;
}
