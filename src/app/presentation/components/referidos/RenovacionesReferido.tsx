import { Repeat } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import type { RenovacionReferido } from '@/app/services/referidos/redComisionesTipos';
import { dinero } from '@/app/utils/formatoComisionesRed';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

/** Renovaciones de una persona de la red y la comisión que generó cada una. Solo lectura. */
export default function RenovacionesReferido({ persona, renovaciones }: { persona: string; renovaciones: RenovacionReferido[] }) {
  if (!renovaciones.length) return null;
  return <Dialog>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" size="sm" className="gap-1 text-xs">
        <Repeat className="h-3 w-3" />{renovaciones.length} {renovaciones.length === 1 ? 'renovación' : 'renovaciones'}
      </Button>
    </DialogTrigger>
    <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Renovaciones de {persona}</DialogTitle>
        <DialogDescription>Cada pago de renovación y las comisiones que salieron de él.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        {renovaciones.map(renovacion => <section key={renovacion.referencia} className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">{renovacion.plan || 'Renovación'}</p>
            <p className="font-semibold">{dinero(renovacion.valor)}</p>
          </div>
          <dl className="grid gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
            <div><dt className="inline">Pagada: </dt><dd className="inline">{formatearFechaHoraColombia(renovacion.fechaPago)}</dd></div>
            <div><dt className="inline">Quedó hasta: </dt><dd className="inline">{formatearFechaHoraColombia(renovacion.nuevoVencimiento)}</dd></div>
            <div className="break-all sm:col-span-2"><dt className="inline">Referencia: </dt><dd className="inline">{renovacion.referencia}</dd></div>
          </dl>
          <div className="space-y-1 border-t pt-2">
            <p className="text-xs font-medium">Comisión generada</p>
            {!renovacion.comisiones.length && <p className="text-xs text-muted-foreground">Esta renovación no tiene comisiones registradas.</p>}
            {renovacion.comisiones.map((comision, indice) => <div key={indice} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2">
                <Badge variant={comision.status === 'pagado' ? 'default' : 'secondary'}>{comision.status}</Badge>
                {comision.beneficiario || 'Beneficiario no disponible'}
                {' · '}Nivel {comision.nivel ?? 'sin confirmar'}{comision.porcentaje != null ? ` · ${Number(comision.porcentaje) * 100}%` : ''}
              </span>
              <strong>{dinero(comision.monto)}</strong>
            </div>)}
          </div>
        </section>)}
      </div>
    </DialogContent>
  </Dialog>;
}
