import { Fragment } from 'react';
import { Eye } from 'lucide-react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { EstadoAsientos } from '../hooks/useAsientosContables';

/** Un renglón por asiento, con todas sus secuencias y el acceso al visualizador. */
export default function AsientosTabla({ estado }: { estado: EstadoAsientos }) {
  const { esInventario, columnas, filas } = estado.presentacion;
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
          {estado.loading && !filas.length ? (
            <TableRow>
              <TableCell colSpan={columnas} className="py-8 text-center"><Precarga variante="seccion" mensaje="Cargando asientos contables" /></TableCell>
            </TableRow>
          ) : filas.length ? filas.map((asiento) => (
            <Fragment key={asiento.id}>
            <TableRow className="bg-muted/30">
              <TableCell className="whitespace-nowrap text-sm">{asiento.fecha}</TableCell>
              <TableCell className="min-w-56">
                {asiento.secuencias.map((secuencia) => (
                  <div key={secuencia.key} className="text-xs">
                    <span className="text-muted-foreground">{secuencia.titulo} </span>
                    <span className="font-mono text-foreground">{secuencia.valor}</span>
                  </div>
                ))}
              </TableCell>
              <TableCell><Badge variant="outline" className="font-normal">{asiento.tipo}</Badge></TableCell>
              <TableCell className="min-w-40 text-sm">
                {esInventario ? (
                  <>
                    <div>{asiento.productoNombre}</div>
                    <div className="font-mono text-xs text-muted-foreground">{asiento.productoSku}</div>
                    <div className="text-xs text-muted-foreground">{asiento.bodega}</div>
                  </>
                ) : asiento.origen}
              </TableCell>
              {esInventario ? (
                <TableCell className="whitespace-nowrap text-sm">{asiento.cantidad}</TableCell>
              ) : null}
              <TableCell className="whitespace-nowrap text-right text-sm font-semibold">{asiento.debito}</TableCell>
              <TableCell className="whitespace-nowrap text-right text-sm font-semibold">{asiento.credito}</TableCell>
              <TableCell className="text-right">
                <Button type="button" variant="outline" size="sm" onClick={asiento.ver}>
                  <Eye className="h-4 w-4" />Ver
                </Button>
                {esInventario ? <Button type="button" variant="outline" size="sm" className="ml-1" onClick={asiento.contabilizar}>Contabilizar</Button> : null}
              </TableCell>
            </TableRow>
            {asiento.lineas.map((linea) => (
              <TableRow key={linea.key}>
                <TableCell colSpan={columnas - 3} className="pl-8 text-sm">
                  <div>{linea.concepto}</div>
                  <div className="text-xs text-muted-foreground">Cuenta: {linea.cuenta}</div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-right text-sm tabular-nums">{linea.debito}</TableCell>
                <TableCell className="whitespace-nowrap text-right text-sm tabular-nums">{linea.credito}</TableCell>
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
