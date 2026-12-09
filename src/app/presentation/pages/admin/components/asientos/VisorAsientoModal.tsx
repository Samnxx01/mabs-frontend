import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AsientoContable } from '@/app/services/inventarioService';
import { formatDate, money, qty, textoUsuarioComprobante } from '../hooks/configComprobanteTipos';
import { etiqueta } from './asientosUtils';

const Dato = ({ titulo, valor, mono = false }: { titulo: string; valor: string; mono?: boolean }) => (
  <div>
    <div className="text-xs text-muted-foreground">{titulo}</div>
    <div className={`break-all text-sm text-foreground ${mono ? 'font-mono text-xs' : ''}`}>{valor}</div>
  </div>
);

/** Visualizador de un asiento: secuencias, partida (débito y crédito) y rastro de auditoría. Solo lectura. */
export default function VisorAsientoModal({ asiento, onClose }: { asiento: AsientoContable | null; onClose: () => void }) {
  const debito = asiento?.lineas.reduce((suma, linea) => suma + linea.debito, 0) || 0;
  const credito = asiento?.lineas.reduce((suma, linea) => suma + linea.credito, 0) || 0;
  const diferenciaCentavos = Math.round(debito * 100) - Math.round(credito * 100);
  return (
    <Dialog open={Boolean(asiento)} onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-3xl overflow-y-auto sm:max-w-3xl">
        {asiento ? (
          <>
            <DialogHeader>
              <DialogTitle>Asiento contable · {etiqueta(asiento.tipo)}</DialogTitle>
              <DialogDescription>{formatDate(asiento.fecha)}{asiento.esReversa ? ' · Contra-asiento' : ''}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 sm:grid-cols-3">
              {asiento.secuencias.map((secuencia) => (
                <Dato key={secuencia.numero} titulo={etiqueta(secuencia.tipo)} valor={secuencia.numero} mono />
              ))}
              {asiento.producto ? (
                <>
                  <Dato titulo="Producto" valor={`${asiento.producto.nombre || '—'} ${asiento.producto.sku || ''}`.trim()} />
                  <Dato titulo="Bodega afectada" valor={asiento.bodega || '—'} />
                  <Dato titulo="Cantidad × costo unitario" valor={`${qty(asiento.cantidad || 0)} × ${money(asiento.costoUnitario || 0)}`} />
                </>
              ) : <Dato titulo="Origen" valor={etiqueta(asiento.origen)} />}
            </div>
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Concepto</TableHead>
                    <TableHead>Cuenta</TableHead>
                    <TableHead className="text-right">Débito</TableHead>
                    <TableHead className="text-right">Crédito</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asiento.lineas.map((linea, indice) => (
                    <TableRow key={`${linea.concepto}-${indice}`}>
                      <TableCell>{etiqueta(linea.concepto)}{linea.bodega ? ` · ${linea.bodega}` : ''}</TableCell>
                      <TableCell className="text-muted-foreground">{linea.cuenta || 'Por parametrizar'}</TableCell>
                      <TableCell className="text-right">{linea.debito ? money(linea.debito) : '—'}</TableCell>
                      <TableCell className="text-right">{linea.credito ? money(linea.credito) : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>Totales</TableCell>
                    <TableCell className="text-right">{money(debito)}</TableCell>
                    <TableCell className="text-right">{money(credito)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            <p role="status" className={`text-sm ${diferenciaCentavos === 0 ? 'text-muted-foreground' : 'font-medium text-destructive'}`}>
              {diferenciaCentavos === 0
                ? 'Asiento cuadrado: el total débito es igual al total crédito.'
                : `Asiento descuadrado: diferencia de ${money(Math.abs(diferenciaCentavos) / 100)}.`}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Dato titulo="Motivo" valor={asiento.motivo || '—'} />
              <Dato titulo="Ejecutado por" valor={textoUsuarioComprobante(asiento.usuario ? { nombre: asiento.usuario.nombre || undefined, correo: asiento.usuario.correo } : null)} />
              <Dato titulo="Origen de la petición" valor={asiento.ip || '—'} />
              <Dato titulo="Hash" valor={asiento.hash || '—'} mono />
              <Dato titulo="Hash anterior" valor={asiento.hashAnterior || 'Primer eslabón'} mono />
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
