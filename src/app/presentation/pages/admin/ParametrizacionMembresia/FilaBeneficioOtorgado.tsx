import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import type { BeneficioOtorgado, VentasBeneficio } from '@/app/services/beneficioPipelineAService';
import { fecha, pesos } from './formatoBeneficio';

const ESTADOS: Record<BeneficioOtorgado['estado'], string> = {
  VIGENTE: 'Vigente', VENCIDO: 'Vencido', SIN_EFECTO: 'Sin efecto (desactivada o reemplazada)', CANCELADO: 'Cancelado',
};

type Props = { fila: BeneficioOtorgado; ventas?: VentasBeneficio; ocupado: boolean; onVentas: () => void; onCancelar: () => void };

/** Un beneficiario: con qué cumplió, el valor de sus ventas y, si sigue vigente, cómo cancelarlo. */
export default function FilaBeneficioOtorgado({ fila, ventas, ocupado, onVentas, onCancelar }: Props) {
  return <li className="space-y-0.5 p-3 text-xs break-all">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-semibold">{fila.correo || 'Usuario sin correo'}</p>
      <div className="flex flex-wrap items-center gap-2">
        {fila.ventas > 0 && <Button type="button" variant="outline" size="sm" disabled={ocupado} aria-expanded={Boolean(ventas)} onClick={onVentas}>{ventas ? 'Ocultar ventas' : 'Ver ventas'}</Button>}
        {fila.estado === 'VIGENTE' && <AlertDialog>
          <AlertDialogTrigger asChild><Button type="button" variant="destructive" size="sm" disabled={ocupado}>Cancelar</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Cancelar este beneficio?</AlertDialogTitle>
              <AlertDialogDescription>La membresía de {fila.correo || 'este usuario'} quedará inactiva de inmediato. El beneficio seguirá en el historial, y los referidos y ventas que contaron no servirán para otro.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction onClick={onCancelar}>Sí, cancelar beneficio</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>}
        <p className={fila.estado === 'VIGENTE' ? 'font-semibold' : 'text-muted-foreground'}>{ESTADOS[fila.estado]}</p>
      </div>
    </div>
    <p>Perfil: {fila.perfiles.length ? fila.perfiles.map(p => `${p.nombre || 'Sin nombre'} (${p.tipo})`).join(', ') : 'sin perfil registrado'}</p>
    <p>Activado: {fecha(fila.fechaActivacion)} · {fila.canceladoEn ? `Cancelado: ${fecha(fila.canceladoEn)}` : `Vence: ${fecha(fila.fechaVencimiento)}`}</p>
    <p className="text-muted-foreground">{[fila.regla.nombre, fila.regla.meta !== null && `meta de ${fila.regla.meta} referidos`,
      fila.regla.montoMinimoVentas !== null && `ventas de más de ${pesos(fila.regla.montoMinimoVentas)} (${fila.ventas} usadas)`,
      fila.veces > 1 && `lo ha recibido ${fila.veces} veces`].filter(Boolean).join(' · ')}</p>
    {fila.referidos.length > 0 && <p className="text-muted-foreground">Referidos que contaron: {fila.referidos.map(correo => correo || 'sin correo').join(', ')}</p>}
    {ventas && <div className="mt-2 space-y-1 rounded-md border p-2">
      <p className="font-semibold">Valor de las ventas usadas: {pesos(ventas.total)}</p>
      <ul className="divide-y">{ventas.ventas.map((venta, indice) => <li key={venta.referencia || indice} className="break-words py-1">
        <p className="font-medium">{venta.numeroFactura ? 'Factura ' + venta.numeroFactura : 'Sin número de factura'} · {pesos(venta.valor)}</p>
        <p className="text-muted-foreground">{[venta.referencia ? 'Pedido ' + venta.referencia : 'Pedido sin referencia', venta.comprador, venta.fecha && fecha(venta.fecha)].filter(Boolean).join(' · ')}</p>
      </li>)}</ul>
    </div>}
  </li>;
}
