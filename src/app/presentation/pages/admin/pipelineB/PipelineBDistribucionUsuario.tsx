import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { type PipelineBDistribucionUsuario as DistribucionUsuario } from '@/app/services/pipelineBComisionService';
import { formatDate, formatPesos } from '../hooks/dashboardPipelineBComisionTipos';
import { TODOS_LOS_USUARIOS, useDistribucionUsuarioPipelineB } from '../hooks/useDistribucionUsuarioPipelineB';

const SITUACIONES = {
  registrada: { etiqueta: 'Registrada', clase: 'bg-success/10' },
  por_aprobar: { etiqueta: 'Por aprobar', clase: 'bg-warning/10' },
  rechazada: { etiqueta: 'Rechazada', clase: 'bg-muted' },
} as const;

/**
 * Filtro por usuario de la trazabilidad: con «Todos» muestra la tabla general (children); al elegir
 * un usuario muestra su reparto en cada venta. Solo presentación: los totales vienen del backend.
 */
export default function PipelineBDistribucionUsuario({ usuarios, children }: {
  usuarios: DistribucionUsuario[];
  children: React.ReactNode;
}): React.ReactElement {
  const { usuario, valor, setSeleccion } = useDistribucionUsuarioPipelineB(usuarios);

  if (!usuarios.length) return <>{children}</>;

  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="pipeline-b-filtro-usuario">Usuario</Label>
        <Select value={valor} onValueChange={setSeleccion}>
          <SelectTrigger id="pipeline-b-filtro-usuario" className="bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS_LOS_USUARIOS}>Todos</SelectItem>
            {usuarios.map((item) => (
              <SelectItem key={item.userId} value={item.userId}>{item.correo || item.userId}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!usuario ? children : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm text-foreground">
            <Badge variant="outline">Registrada: {formatPesos(usuario.totalRegistrado)}</Badge>
            <Badge variant="outline">Por aprobar: {formatPesos(usuario.totalPorAprobar)}</Badge>
            <Badge variant="outline">Participaciones: {usuario.ventas.length}</Badge>
          </div>
          <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
            <Table className="min-w-[800px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Venta</TableHead>
                  <TableHead>Comprador</TableHead>
                  <TableHead>Generación</TableHead>
                  <TableHead className="text-right">Porcentaje</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="text-right">Recibe</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usuario.ventas.map((venta) => (
                  <TableRow key={`${venta.ventasComissionId}-${venta.gen}`}>
                    <TableCell className="font-medium">{venta.referencia || 'Sin referencia'}</TableCell>
                    <TableCell>{venta.comprador || 'Sin comprador'}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">Gen {venta.gen}</Badge></TableCell>
                    <TableCell className="text-right">{venta.percent}%</TableCell>
                    <TableCell className="whitespace-nowrap text-right">{formatPesos(venta.montoBase)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">{formatPesos(venta.monto)}</TableCell>
                    <TableCell>
                      <Badge className={`${SITUACIONES[venta.situacion].clase} text-foreground`}>
                        {SITUACIONES[venta.situacion].etiqueta}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(venta.fecha)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
