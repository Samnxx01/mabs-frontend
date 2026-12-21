import { useState } from 'react';
import { ChevronDown, ChevronRight, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { NodoReferido } from '@/app/services/referidos/redComisionesTipos';
import { usePaginaRed } from '@/app/hooks/referidos/usePaginaRed';
import PaginacionRed from './PaginacionRed';
import DetalleNodoReferido from './DetalleNodoReferido';
import RenovacionesReferido from './RenovacionesReferido';
export default function NodoReferidoComisiones({ nodo, padre }: { nodo: NodoReferido; padre?: string }) {
  const [abierto, setAbierto] = useState(false);
  const nombre = [nodo.usuario.nombre, nodo.usuario.apellido].filter(Boolean).join(' ') || 'Referido';
  const vouchers = nodo.vouchersHistoricos || [];
  const paginaHijos = usePaginaRed(nodo.referidos);

  return (
    <div className="space-y-2">
      <div className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/30">
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => setAbierto((valor) => !valor)}
        className="flex min-w-0 flex-1 basis-full items-center gap-3 text-left sm:basis-0"
      >
        {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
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
          <DetalleNodoReferido nodo={nodo} nombre={nombre} />
          {paginaHijos.items.map((hijo) => <NodoReferidoComisiones key={hijo.usuario.id} nodo={hijo} padre={nodo.usuario.correo || nombre} />)}
          <PaginacionRed {...paginaHijos} nombre="Referidos de esta rama" />
        </div>
      )}
    </div>
  );
}

