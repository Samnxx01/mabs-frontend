import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AsientoVista } from '@/app/services/contabilidad/asientosVistaService';

const Dato = ({ titulo, valor, mono = false }: { titulo: string; valor: string; mono?: boolean }) => (
  <div><div className="text-xs text-muted-foreground">{titulo}</div><div className={mono ? 'break-all font-mono text-xs text-foreground' : 'break-all text-sm text-foreground'}>{valor}</div></div>
);

/** Vista de solo lectura: balance, importes, etiquetas y auditoria se reciben preparados. */
export default function VisorAsientoModal({ modelo, onClose }: { modelo: AsientoVista | null; onClose: () => void }) {
  return <Dialog open={Boolean(modelo)} onOpenChange={onClose}><DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-3xl overflow-y-auto sm:max-w-3xl">
    {modelo ? <>
      <DialogHeader><DialogTitle>{modelo.titulo}</DialogTitle><DialogDescription>{modelo.descripcion}</DialogDescription></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-3">{modelo.datos.map((dato) => <Dato key={dato.titulo} {...dato} />)}</div>
      <div className="overflow-x-auto rounded-md border border-border"><Table><TableHeader><TableRow><TableHead>Concepto</TableHead><TableHead>Cuenta</TableHead><TableHead className="text-right">Débito</TableHead><TableHead className="text-right">Crédito</TableHead></TableRow></TableHeader>
        <TableBody>{modelo.lineas.map((linea) => <TableRow key={linea.key}><TableCell>{linea.concepto}</TableCell><TableCell>{linea.cuenta}</TableCell><TableCell className="text-right">{linea.debito}</TableCell><TableCell className="text-right">{linea.credito}</TableCell></TableRow>)}</TableBody>
        <TableFooter><TableRow><TableCell colSpan={2}>Totales</TableCell><TableCell className="text-right">{modelo.debito}</TableCell><TableCell className="text-right">{modelo.credito}</TableCell></TableRow></TableFooter>
      </Table></div>
      <p role="status" className={modelo.cuadrado ? 'text-sm text-muted-foreground' : 'text-sm font-medium text-destructive'}>{modelo.balance}</p>
      <div className="grid gap-3 sm:grid-cols-2">{modelo.auditoria.map((dato) => <Dato key={dato.titulo} {...dato} />)}</div>
    </> : null}
  </DialogContent></Dialog>;
}
