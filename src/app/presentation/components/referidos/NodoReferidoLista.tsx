import { useState } from 'react';
import { ChevronDown, ChevronRight, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { NodoReferido } from '@/app/services/referidos/redReferidosTipos';
import { dinero, fecha } from '@/app/utils/formatoRedReferidos';

export default function NodoReferidoLista({ nodo }: { nodo: NodoReferido }) {
  const [abierto, setAbierto] = useState(true);
  const nombre = [nodo.usuario.nombre, nodo.usuario.apellido].filter(Boolean).join(' ') || 'Referido';
  const vouchers = nodo.vouchersHistoricos || [];

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setAbierto((valor) => !valor)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted/30"
      >
        {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
          <Users className="h-4 w-4 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{nombre}</p>
          <p className="truncate text-xs text-muted-foreground">{nodo.usuario.correo || 'Correo no disponible'}</p>
        </div>
        <Badge variant="outline">Nivel {nodo.nivel}</Badge>
        <Badge variant="secondary">{vouchers.length} voucher(s)</Badge>
      </button>

      {abierto && (
        <div className="ml-5 space-y-3 border-l border-border pl-4">
          {vouchers.length > 0 && (
            <div className="space-y-2">
              {vouchers.map((voucher, indice) => (
                <div
                  key={voucher._id || voucher.iud || `${nodo.usuario.id}-${indice}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/70 p-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Badge variant={voucher.status === 'pagado' ? 'default' : 'secondary'}>
                      {voucher.status || 'pendiente'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {voucher.motivo || 'referido'} · {fecha(voucher.fecha)}
                    </span>
                  </div>
                  <span className="text-sm font-semibold">{dinero(Number(voucher.montoGanado || 0))}</span>
                </div>
              ))}
            </div>
          )}
          {!vouchers.length && (
            <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
              Este referido todavía no tiene vouchers.
            </p>
          )}
          {nodo.referidos.map((hijo) => <NodoReferidoLista key={hijo.usuario.id} nodo={hijo} />)}
        </div>
      )}
    </div>
  );
}
