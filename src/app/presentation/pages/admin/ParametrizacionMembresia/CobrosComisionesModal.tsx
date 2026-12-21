import { useState } from 'react';
import { HandCoins, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCobrosRecibidos } from '@/app/hooks/useCobrosRecibidos';
import type { EstadoCobro } from '@/app/services/cobroComisionesService';
import FilaCobroRecibido from './FilaCobroRecibido';

const ESTADOS: [EstadoCobro, string][] = [['SOLICITADO', 'Por pagar'], ['PAGADO', 'Pagados'], ['RECHAZADO', 'Rechazados']];

/** Parametriza el monto mínimo para cobrar comisiones y atiende las solicitudes de los usuarios. */
export default function CobrosComisionesModal({ configurar = false }: { configurar?: boolean }) {
  const Icono = configurar ? SlidersHorizontal : HandCoins;
  const titulo = configurar ? 'Monto mínimo de cobro' : 'Cobro de comisiones';
  const [open, setOpen] = useState(false);
  const { lista, error, ocupado, estado, parametro, setParametro, cambiarEstado, irAPagina, guardar, pagar, rechazar } = useCobrosRecibidos(open);
  return <>
    <Button type="button" variant="outline" className="gap-2" onClick={() => setOpen(true)}><Icono className="h-4 w-4" />{titulo}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className={configurar ? "sm:max-w-md max-h-[85dvh] overflow-y-auto" : "sm:max-w-2xl max-h-[85dvh] overflow-y-auto"}>
        <DialogHeader><DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{configurar
            ? 'Al alcanzar este saldo en comisiones, los usuarios con información personal completa y cuenta bancaria activa podrán solicitar el pago.'
            : 'Realiza la transferencia y registra aquí su confirmación o el rechazo de la solicitud.'}</DialogDescription></DialogHeader>
        {configurar ? (error ? <p role="alert">{error}</p> : !lista ? <p role="status">Cargando…</p> :
        <form className="space-y-3 rounded-md border p-3" onSubmit={event => { event.preventDefault(); void guardar().then(ok => { if (ok) setOpen(false); }); }}>
          <div className="flex items-center gap-2">
            <Checkbox id="cobro-activo" checked={parametro.activo} onCheckedChange={valor => setParametro(previo => ({ ...previo, activo: valor === true }))} />
            <Label htmlFor="cobro-activo">Permitir que los usuarios cobren sus comisiones</Label>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor="cobro-minimo">Monto mínimo para cobrar (pesos)</Label>
              <Input id="cobro-minimo" type="number" min="1" max="1000000000" step="0.01" required value={parametro.montoMinimo} onChange={event => setParametro(previo => ({ ...previo, montoMinimo: event.target.value }))} />
            </div>
            <Button type="submit" disabled={ocupado || !lista || !(Number(parametro.montoMinimo) >= 1)}>Guardar</Button>
          </div>
        </form>) :
        <section aria-label="Solicitudes de cobro" className="space-y-2">
          <div role="group" aria-label="Estado" className="flex flex-wrap gap-1">
            {ESTADOS.map(([valor, nombre]) => <Button key={valor} type="button" size="sm" variant={estado === valor ? 'secondary' : 'ghost'} aria-pressed={estado === valor} onClick={() => cambiarEstado(valor)}>
              {nombre}{valor === 'SOLICITADO' && lista ? ` (${lista.pendientes})` : ''}</Button>)}
          </div>
          {error ? <p role="alert" className="text-sm">{error}</p> : !lista ? <p role="status" className="text-sm">Cargando...</p>
            : !lista.filas.length ? <p className="text-sm text-muted-foreground">No hay cobros en este estado.</p> : <ul className="divide-y rounded-md border">
              {lista.filas.map(fila => <FilaCobroRecibido key={fila.id} fila={fila} ocupado={ocupado} onPagar={texto => pagar(fila.id, texto)} onRechazar={texto => rechazar(fila.id, texto)} />)}
            </ul>}
          {lista && lista.paginas > 1 && <div className="flex items-center justify-end gap-2 text-sm">
            <Button type="button" variant="outline" size="sm" disabled={ocupado || lista.pagina <= 1} onClick={() => irAPagina(lista.pagina - 1)}>Anterior</Button>
            <span>Página {lista.pagina} de {lista.paginas}</span>
            <Button type="button" variant="outline" size="sm" disabled={ocupado || lista.pagina >= lista.paginas} onClick={() => irAPagina(lista.pagina + 1)}>Siguiente</Button>
          </div>}
        </section>}
      </DialogContent>
    </Dialog>
  </>;
}
