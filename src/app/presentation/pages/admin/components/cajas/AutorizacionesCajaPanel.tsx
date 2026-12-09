import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { CatalogoCaja, OpcionesCaja } from '@/app/services/cajasParametrizacionService';
import { useAutorizacionesCaja } from '../hooks/useAutorizacionesCaja';
import SelectorSimple from './SelectorSimple';
import { estadoAutorizacion, fechaHora, nombreDe } from './cajasUtils';

/** Concede autorizaciones de un solo uso y muestra las recientes. */
export default function AutorizacionesCajaPanel({ catalogo, opciones }: { catalogo: CatalogoCaja; opciones: OpcionesCaja }) {
  const a = useAutorizacionesCaja();
  const operaciones = catalogo.operaciones.map((o) => ({ id: o.codigo, nombre: o.etiqueta }));
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        <SelectorSimple etiqueta="Operación" valor={a.form.operacion} opciones={operaciones} onChange={(operacion) => a.cambiar({ operacion })} />
        <SelectorSimple etiqueta="Punto de venta" valor={a.form.cajaId} opciones={opciones.puntosVenta} onChange={(cajaId) => a.cambiar({ cajaId })} />
        <SelectorSimple etiqueta="Cajera o cajero" valor={a.form.cajeroId} opciones={opciones.usuarios} onChange={(cajeroId) => a.cambiar({ cajeroId })} />
        <div className="space-y-1">
          <Label htmlFor="aut-monto">Monto máximo (opcional)</Label>
          <Input id="aut-monto" type="number" min={0} value={a.form.montoMaximo ?? ''} onChange={(e) => a.cambiar({ montoMaximo: e.target.value === '' ? null : Number(e.target.value) })} />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="aut-motivo">Motivo</Label>
          <Input id="aut-motivo" maxLength={500} value={a.form.motivo} onChange={(e) => a.cambiar({ motivo: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="button" size="sm" disabled={!a.completa || a.guardando} onClick={() => void a.conceder()}>Autorizar</Button>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Operación</TableHead><TableHead>Caja</TableHead><TableHead>Cajera o cajero</TableHead><TableHead>Motivo</TableHead><TableHead>Vence</TableHead><TableHead>Estado</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {a.lista.length === 0 ? <TableRow><TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">Sin autorizaciones.</TableCell></TableRow> : null}
            {a.lista.map((fila) => (
              <TableRow key={fila._id}>
                <TableCell>{nombreDe(operaciones, fila.operacion)}</TableCell>
                <TableCell>{nombreDe(opciones.puntosVenta, fila.cajaId)}</TableCell>
                <TableCell>{nombreDe(opciones.usuarios, fila.cajeroId)}</TableCell>
                <TableCell className="max-w-64">{fila.motivo}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">{fechaHora(fila.venceEn)}</TableCell>
                <TableCell>{estadoAutorizacion(fila)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
