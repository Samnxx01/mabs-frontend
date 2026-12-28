/**
 * Tabla de captura por producto de la nota de ajuste (cantidad y, en ajustes de precio, precio nuevo). Sin lógica.
 * EN: Per-product capture table of the adjustment note (presentational).
 */
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { EntradaLinea, LineaOrden, ModoNotaAjuste } from '@/app/utils/compras/notaAjuste';

interface Props {
  modo: ModoNotaAjuste;
  lineas: LineaOrden[];
  entradas: Record<string, EntradaLinea>;
  onLinea: (sku: string, campo: keyof EntradaLinea, valor: string) => void;
}

const CAMPO = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm';

export default function LineasAjusteNota({ modo, lineas, entradas, onLinea }: Props): React.ReactElement {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>SKU</TableHead>
          <TableHead className="text-right">Recibido</TableHead>
          <TableHead className="text-right">Costo actual</TableHead>
          <TableHead className="w-36">{modo === 'FALTANTE' ? 'Cantidad faltante' : modo === 'CANTIDAD' ? 'Cantidad sobrante' : 'Cantidad'}</TableHead>
          {modo === 'PRECIO' ? <TableHead className="w-36">Precio nuevo</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {lineas.map((l) => (
          <TableRow key={l.sku}>
            <TableCell>{l.sku}</TableCell>
            <TableCell className="text-right">{l.recibida.toLocaleString('es-CO')}</TableCell>
            <TableCell className="text-right">$ {l.costoUnitario.toLocaleString('es-CO')}</TableCell>
            <TableCell>
              <input type="number" min={0} step="any" className={CAMPO} aria-label={`Cantidad de ${l.sku}`} value={entradas[l.sku]?.cantidad ?? ''} onChange={(e) => onLinea(l.sku, 'cantidad', e.target.value)} />
            </TableCell>
            {modo === 'PRECIO' ? (
              <TableCell>
                <input type="number" min={0} step="any" className={CAMPO} aria-label={`Precio nuevo de ${l.sku}`} value={entradas[l.sku]?.precio ?? ''} onChange={(e) => onLinea(l.sku, 'precio', e.target.value)} />
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
