import { HandCoins, Loader2 } from 'lucide-react';
import { explicarCobro } from '@/app/application/membresia/cobroComisiones';
import type { CobroComision, ResumenCobro } from '@/app/services/cobroComisionesService';
import { dinero, fecha } from '@/app/utils/formatoComisionesRed';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

/** Botón «Cobrar comisiones»: se activa al alcanzar el monto parametrizado y pide confirmar monto y cuenta. */
export function BotonCobrarComisiones({ resumen, solicitando, onSolicitar }: { resumen: ResumenCobro | null; solicitando: boolean; onSolicitar: () => void }) {
  if (!resumen?.habilitado) return null;
  return <div className="flex max-w-xs flex-col gap-1 sm:items-end sm:text-right">
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" className="gap-2 self-start sm:self-end" disabled={!resumen.puedeCobrar || solicitando} aria-describedby="cobro-comisiones-detalle">
          {solicitando ? <Loader2 className="h-4 w-4 animate-spin" /> : <HandCoins className="h-4 w-4" />}
          {solicitando ? 'Solicitando…' : 'Cobrar comisiones'}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Cobrar {dinero(resumen.disponible)}?</AlertDialogTitle>
          <AlertDialogDescription>
            Enviaremos tu solicitud para revisión. Cuando se apruebe, te transferiremos a tu cuenta {resumen.cuenta?.banco} {resumen.cuenta?.numero}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Volver</AlertDialogCancel>
          <AlertDialogAction onClick={onSolicitar}>Solicitar cobro</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <p id="cobro-comisiones-detalle" className="text-xs font-normal text-muted-foreground">{explicarCobro(resumen, dinero)}</p>
  </div>;
}

const detalle = (cobro: CobroComision): string => {
  if (cobro.estado === 'PAGADO') return `Pagado el ${fecha(cobro.resueltoEn ?? undefined)} · referencia ${cobro.referenciaPago || 'sin registrar'}`;
  if (cobro.estado === 'RECHAZADO') return `Rechazado el ${fecha(cobro.resueltoEn ?? undefined)} · ${cobro.motivoRechazo || 'sin motivo'}`;
  return `Solicitado el ${fecha(cobro.fecha)} · en revisión`;
};

/** Últimas solicitudes de cobro del usuario y su resultado. */
export function HistorialCobros({ cobros }: { cobros: CobroComision[] }) {
  if (!cobros.length) return null;
  return <div className="mt-4 border-t border-border pt-4">
    <p className="text-xs text-muted-foreground">Cobros de tus comisiones</p>
    <ul className="divide-y divide-border">
      {cobros.map(cobro => <li key={cobro.id} className="flex items-start justify-between gap-3 py-2">
        <div>
          <p className="text-sm font-medium text-foreground">Cobro de comisiones</p>
          <p className="break-words text-xs text-muted-foreground">{detalle(cobro)}</p>
        </div>
        <p className="whitespace-nowrap text-sm font-semibold text-foreground">{dinero(cobro.monto)}</p>
      </li>)}
    </ul>
  </div>;
}
