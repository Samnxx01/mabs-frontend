import { useState } from 'react';
import { ChevronDown, ChevronRight, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { NodoReferido } from '@/app/services/referidos/redComisionesTipos';
import { dinero, fecha } from '@/app/utils/formatoComisionesRed';
import { usePaginaRed } from '@/app/hooks/referidos/usePaginaRed';
import PaginacionRed from './PaginacionRed';
import RenovacionesReferido from './RenovacionesReferido';
export default function NodoReferidoComisiones({ nodo, padre }: { nodo: NodoReferido; padre?: string }) {
  const [abierto, setAbierto] = useState(false);
  const nombre = [nodo.usuario.nombre, nodo.usuario.apellido].filter(Boolean).join(' ') || 'Referido';
  const vouchers = nodo.vouchersHistoricos || [];
  const paginaVouchers = usePaginaRed(vouchers);
  const paginaHijos = usePaginaRed(nodo.referidos);

  return (
    <div className="space-y-2">
      <div className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/30">
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => setAbierto((valor) => !valor)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
          <Users className="h-4 w-4 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{nombre}</p>
          <p className="truncate text-xs text-muted-foreground">{nodo.usuario.correo || 'Correo no disponible'}</p>
          <p className="text-xs text-muted-foreground">
            {nodo.origenHistorico ? 'Registro histórico de comisión; padre directo sin confirmar' :
              `Referidor directo: ${nodo.padreReferidor?.correo || nodo.padreReferidor?.nombre || padre || 'No disponible'}`}
          </p>
        </div>
      </button>
        <RenovacionesReferido persona={nodo.usuario.correo || nombre} renovaciones={nodo.renovaciones || []} />
        <Badge variant="outline">Profundidad de red {nodo.nivel}</Badge>
        <Badge variant="secondary">{vouchers.length} comisión(es) por sus compras</Badge>
      </div>

      {abierto && (
        <div className="ml-5 space-y-3 border-l border-border pl-4">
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
          {paginaHijos.items.map((hijo) => <NodoReferidoComisiones key={hijo.usuario.id} nodo={hijo} padre={nodo.usuario.correo || nombre} />)}
          <PaginacionRed {...paginaHijos} nombre="Referidos de esta rama" />
        </div>
      )}
    </div>
  );
}

