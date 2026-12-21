import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CobroRecibido } from '@/app/services/cobroComisionesService';
import { dinero, fecha } from '@/app/utils/formatoComisionesRed';

type Props = { fila: CobroRecibido; ocupado: boolean; onPagar: (referencia: string) => Promise<boolean>; onRechazar: (motivo: string) => Promise<boolean> };

/** Una solicitud de cobro: a dónde transferir y, si sigue abierta, cómo confirmarla o rechazarla. */
export default function FilaCobroRecibido({ fila, ocupado, onPagar, onRechazar }: Props) {
  const [accion, setAccion] = useState<'pagar' | 'rechazar' | null>(null);
  const [texto, setTexto] = useState('');
  const { cuenta } = fila;
  const elegir = (nueva: 'pagar' | 'rechazar') => { setAccion(accion === nueva ? null : nueva); setTexto(''); };
  const enviar = async () => {
    if (await (accion === 'pagar' ? onPagar : onRechazar)(texto.trim())) setAccion(null);
  };
  return <li className="space-y-2 p-3 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="break-all text-sm font-semibold">{fila.correo || 'Usuario sin correo'}</p>
      <p className="text-sm font-semibold">{dinero(fila.monto)}</p>
    </div>
    <p className="break-words">{[cuenta.banco, cuenta.tipoCuenta, cuenta.numeroCuenta].filter(Boolean).join(' · ')}<br />
      {cuenta.titular} · {[cuenta.tipoDocumento, cuenta.numeroDocumento].filter(Boolean).join(' ')}</p>
    <p className="break-words text-muted-foreground">Solicitado: {fecha(fila.fecha)} · {fila.comisiones} {fila.comisiones === 1 ? 'comisión' : 'comisiones'}
      {fila.resueltoEn && ` · Resuelto: ${fecha(fila.resueltoEn)}`}{fila.referenciaPago && ` · Referencia: ${fila.referenciaPago}`}{fila.motivoRechazo && ` · Motivo: ${fila.motivoRechazo}`}</p>
    {fila.estado === 'SOLICITADO' && <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={ocupado} aria-expanded={accion === 'pagar'} onClick={() => elegir('pagar')}>Ya transferí</Button>
        <Button type="button" size="sm" variant="outline" disabled={ocupado} aria-expanded={accion === 'rechazar'} onClick={() => elegir('rechazar')}>Rechazar</Button>
      </div>
      {accion && <form className="space-y-2 rounded-md border p-2" onSubmit={event => { event.preventDefault(); void enviar(); }}>
        <Label htmlFor={`cobro-${fila.id}`}>{accion === 'pagar' ? 'Referencia de la transferencia' : 'Motivo del rechazo (lo verá el usuario)'}</Label>
        <div className="flex flex-wrap gap-2">
          <Input id={`cobro-${fila.id}`} className="h-9 min-w-0 flex-1" required minLength={3} maxLength={accion === 'pagar' ? 100 : 300} value={texto} onChange={event => setTexto(event.target.value)} />
          <Button type="submit" size="sm" className="h-9" disabled={ocupado || texto.trim().length < 3}>{accion === 'pagar' ? 'Confirmar pago' : 'Confirmar rechazo'}</Button>
        </div>
      </form>}
    </>}
  </li>;
}
