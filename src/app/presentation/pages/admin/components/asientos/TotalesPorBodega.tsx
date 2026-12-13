import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { BodegaVista } from '@/app/services/contabilidad/asientosVistaService';

/** Entradas y salidas del periodo por la bodega cuyo stock afectó cada asiento. */
export default function TotalesPorBodega({ filas }: { filas: BodegaVista[] }) {
  if (!filas.length) return null;
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Bodega</TableHead>
            <TableHead className="text-right">Entradas</TableHead>
            <TableHead className="text-right">Valor entradas</TableHead>
            <TableHead className="text-right">Salidas</TableHead>
            <TableHead className="text-right">Valor salidas</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((fila) => (
            <TableRow key={fila.key}>
              <TableCell className="text-sm">{fila.bodega}</TableCell>
              <TableCell className="text-right text-sm">{fila.entradas}</TableCell>
              <TableCell className="text-right text-sm">{fila.valorEntradas}</TableCell>
              <TableCell className="text-right text-sm">{fila.salidas}</TableCell>
              <TableCell className="text-right text-sm">{fila.valorSalidas}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
