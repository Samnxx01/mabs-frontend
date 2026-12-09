import { Fragment } from 'react';
import { Eye } from 'lucide-react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { EstadoAsientos } from '../hooks/useAsientosContables';
import { formatDate, money, qty } from '../hooks/configComprobanteTipos';
import { etiqueta } from './asientosUtils';

/** Un renglón por asiento, con todas sus secuencias y el acceso al visualizador. */
export default function AsientosTabla({ estado }: { estado: EstadoAsientos }) {
  const esInventario = estado.vista === 'asientos';
  const columnas = esInventario ? 8 : 7;
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Secuencias</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>{esInventario ? 'Producto' : 'Origen'}</TableHead>
            {esInventario ? <TableHead>Cantidad</TableHead> : null}
            <TableHead className="text-right">Débito</TableHead>
            <TableHead className="text-right">Crédito</TableHead>
            <TableHead className="text-right">Asiento</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {estado.loading && !estado.pagina.data.length ? (
            <TableRow>
              <TableCell colSpan={columnas} className="py-8 text-center"><Precarga variante="seccion" mensaje="Cargando asientos contables" /></TableCell>
            </TableRow>
          ) : estado.pagina.data.length ? estado.pagina.data.map((asiento) => (
            <Fragment key={asiento.id}>
            <TableRow className="bg-muted/30">
              <TableCell className="whitespace-nowrap text-sm">{formatDate(asiento.fecha)}</TableCell>
              <TableCell className="min-w-56">
                {asiento.secuencias.map((secuencia) => (
                  <div key={secuencia.numero} className="text-xs">
                    <span className="text-muted-foreground">{etiqueta(secuencia.tipo)} </span>
                    <span className="font-mono text-foreground">{secuencia.numero}</span>
                  </div>
                ))}
              </TableCell>
              <TableCell><Badge variant="outline" className="font-normal">{etiqueta(asiento.tipo)}</Badge></TableCell>
              <TableCell className="min-w-40 text-sm">
                {esInventario ? (
                  <>
                    <div>{asiento.producto?.nombre || '—'}</div>
                    <div className="font-mono text-xs text-muted-foreground">{asiento.producto?.sku}</div>
                    <div className="text-xs text-muted-foreground">Bodega: {asiento.bodega || '—'}</div>
                  </>
                ) : etiqueta(asiento.origen)}
              </TableCell>
              {esInventario ? (
                <TableCell className="whitespace-nowrap text-sm">{asiento.direccion === 'IN' ? '+' : '−'}{qty(asiento.cantidad || 0)}</TableCell>
              ) : null}
              <TableCell className="whitespace-nowrap text-right text-sm font-semibold">{money(asiento.lineas.reduce((suma, linea) => suma + linea.debito, 0))}</TableCell>
              <TableCell className="whitespace-nowrap text-right text-sm font-semibold">{money(asiento.lineas.reduce((suma, linea) => suma + linea.credito, 0))}</TableCell>
              <TableCell className="text-right">
                <Button type="button" variant="outline" size="sm" onClick={() => estado.setSeleccionado(asiento)}>
                  <Eye className="h-4 w-4" />Ver
                </Button>
              </TableCell>
            </TableRow>
            {asiento.lineas.map((linea, indice) => (
              <TableRow key={`${linea.concepto}-${indice}`}>
                <TableCell colSpan={columnas - 3} className="pl-8 text-sm">
                  <div>{etiqueta(linea.concepto)}{linea.bodega ? ` · ${linea.bodega}` : ''}</div>
                  <div className="text-xs text-muted-foreground">Cuenta: {linea.cuenta || 'Por parametrizar'}</div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-right text-sm tabular-nums">{linea.debito ? money(linea.debito) : '—'}</TableCell>
                <TableCell className="whitespace-nowrap text-right text-sm tabular-nums">{linea.credito ? money(linea.credito) : '—'}</TableCell>
                <TableCell />
              </TableRow>
            ))}
            </Fragment>
          )) : (
            <TableRow>
              <TableCell colSpan={columnas} className="py-8 text-center text-sm text-muted-foreground">
                No hay asientos en el periodo seleccionado.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
