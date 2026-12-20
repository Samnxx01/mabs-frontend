import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TODOS_LOS_BENEFICIARIOS, useFiltroUsuarioRed } from '@/app/hooks/referidos/useFiltroUsuarioRed';
import type { ComisionRed, ResumenComisionesRed } from '@/app/services/referidos/redComisionesTipos';
import { dinero, fecha } from '@/app/utils/formatoComisionesRed';
import PaginacionRed from './PaginacionRed';

const CONCEPTOS = { producto: 'Producto', membresia: 'Membresía' } as const;

/**
 * Filtro por usuario del árbol de referidos: con «Todos» muestra la vista general (children); al elegir
 * un beneficiario muestra cada comisión que recibe. Solo presentación.
 */
export default function FiltroUsuarioRed({ beneficiarios, comisiones, children }: {
  beneficiarios: NonNullable<ResumenComisionesRed['beneficiarios']>;
  comisiones: ComisionRed[];
  children: React.ReactNode;
}): React.ReactElement {
  const { usuario, valor, pagina, elegir } = useFiltroUsuarioRed(beneficiarios, comisiones);

  if (!beneficiarios.length || !comisiones.length) return <>{children}</>;

  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="red-filtro-usuario">Usuario</Label>
        <Select value={valor} onValueChange={elegir}>
          <SelectTrigger id="red-filtro-usuario" className="bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS_LOS_BENEFICIARIOS}>Todos</SelectItem>
            {beneficiarios.map((item) => (
              <SelectItem key={item.usuarioId} value={item.usuarioId}>{item.correo || item.usuarioId}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!usuario ? children : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Badge variant="outline">Total: {dinero(usuario.totalGenerado)}</Badge>
            <Badge variant="outline">Pendiente: {dinero(usuario.totalPendiente)}</Badge>
            <Badge variant="outline">Pagado: {dinero(usuario.totalPagado)}</Badge>
            <Badge variant="outline">Comisiones: {pagina.total}</Badge>
          </div>
          <div className="w-full overflow-x-auto rounded-lg border">
            <Table className="min-w-[850px] text-xs">
              <TableHeader>
                <TableRow>
                  <TableHead>Por la compra de</TableHead>
                  <TableHead>Concepto</TableHead>
                  <TableHead>Generación</TableHead>
                  <TableHead className="text-right">Porcentaje</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="text-right">Recibe</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagina.items.map((fila, indice) => (
                  <TableRow key={fila.id || indice}>
                    <TableCell className="font-medium">{fila.referido || 'Sin correo'}</TableCell>
                    <TableCell>{CONCEPTOS[fila.concepto]}</TableCell>
                    <TableCell>{fila.generacion != null ? `Gen ${fila.generacion}` : '—'}</TableCell>
                    <TableCell className="text-right">{fila.porcentaje != null ? `${fila.porcentaje}%` : '—'}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">{dinero(fila.base)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">{dinero(fila.monto)}</TableCell>
                    <TableCell>
                      <Badge variant={fila.status === 'pagado' ? 'default' : 'secondary'}>{fila.status}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fecha(fila.fecha ?? undefined)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginacionRed {...pagina} nombre="Comisiones" />
        </>
      )}
    </div>
  );
}
