/**
 * Cobro del POS electrónico: cliente opcional, medios de pago y «Revisar y emitir». Solo presentación.
 * Los impuestos y el total definitivos los calcula el servidor en la vista previa.
 * EN: Payment panel of the POS electronic screen (presentation only).
 */
import { Receipt, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ListaMensajes } from '@/app/presentation/components/compras/CompraUi';
import SelectorClientePos from '@/app/presentation/components/pos-electronico/SelectorClientePos';
import { ETIQUETA_MEDIO_POS, MEDIOS_PAGO_POS } from '@/app/utils/documentoPos';
import type { MedioPagoPos } from '@/app/types/documentoPos';
import type { useVentaPosElectronico } from '@/app/hooks/pos/useVentaPosElectronico';

const SELECT_CLS = 'h-9 rounded-md border border-input bg-background px-2 text-sm';
const cop = (n: number): string => `$ ${n.toLocaleString('es-CO')}`;

export default function CobroPosElectronico({ v }: { v: Omit<ReturnType<typeof useVentaPosElectronico>, 'scanRef'> }): React.ReactElement {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Cobro</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <SelectorClientePos cliente={v.cliente} onCambio={v.setCliente} />
        <div className="flex justify-between font-semibold"><span>Subtotal</span><span>{cop(v.subtotal)}</span></div>
        <p className="text-xs text-muted-foreground">Sin impuestos. «Revisar y emitir» muestra el total con impuestos que calcula el servidor.</p>
        {v.pagos.map((p, i) => (
          <div key={i} className="flex gap-2">
            <select aria-label="Medio de pago" className={SELECT_CLS} value={p.medio} onChange={(e) => v.cambiarPago(i, { medio: e.target.value as MedioPagoPos })}>
              {MEDIOS_PAGO_POS.map((m) => <option key={m} value={m}>{ETIQUETA_MEDIO_POS[m]}</option>)}
            </select>
            <Input type="number" min={0} value={p.valor || ''} placeholder="Valor" onChange={(e) => v.cambiarPago(i, { valor: Number(e.target.value) || 0 })} />
            {v.pagos.length > 1 ? <Button size="icon" variant="ghost" aria-label="Quitar medio" onClick={() => v.quitarPago(i)}><Trash2 className="h-4 w-4" /></Button> : null}
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={v.agregarPago}>+ Medio de pago</Button>
        <div className="flex justify-between text-sm"><span>Recibido</span><span>{cop(v.recibido)}</span></div>
        <ListaMensajes mensajes={v.errores} />
        <Button className="w-full" disabled={v.emitiendo || v.vista.cargando || v.lineas.length === 0} onClick={() => { void v.revisar(); }}>
          <Receipt className="mr-2 h-4 w-4" /> Revisar y emitir
        </Button>
      </CardContent>
    </Card>
  );
}
