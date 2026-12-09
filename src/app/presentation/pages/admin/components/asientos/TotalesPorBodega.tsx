import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AsientosPage } from '@/app/services/inventarioService';
import { money, qty } from '../hooks/configComprobanteTipos';

/** Entradas y salidas del periodo por la bodega cuyo stock afectó cada asiento. */
export default function TotalesPorBodega({ filas }: { filas: NonNullable<AsientosPage['resumen']['porBodega']> }) {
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
            <TableRow key={fila.bodega ?? 'sin-bodega'}>
              <TableCell className="text-sm">{fila.bodega || 'Sin bodega (registros anteriores)'}</TableCell>
              <TableCell className="text-right text-sm">{qty(fila.cantidadEntrada)}</TableCell>
              <TableCell className="text-right text-sm">{money(fila.valorEntrada)}</TableCell>
              <TableCell className="text-right text-sm">{qty(fila.cantidadSalida)}</TableCell>
              <TableCell className="text-right text-sm">{money(fila.valorSalida)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
