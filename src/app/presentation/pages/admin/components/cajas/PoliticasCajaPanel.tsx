import { History, Pencil, Plus, Power } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { EstadoParametrizacionCajas } from '../hooks/useParametrizacionCajas';
import { fechaHora, resumenAlcance } from './cajasUtils';

/** Listado de políticas con su versión, vigencia y acciones. */
export default function PoliticasCajaPanel({ estado }: { estado: EstadoParametrizacionCajas }) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button type="button" size="sm" disabled={!estado.catalogo} onClick={() => estado.setEdicion(null)}><Plus className="h-4 w-4" />Nueva política</Button>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Política</TableHead><TableHead>Alcance</TableHead><TableHead>Estado</TableHead>
              <TableHead>Versión</TableHead><TableHead>Vigencia</TableHead><TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estado.politicas.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No hay políticas: el POS opera sin restricciones adicionales.</TableCell></TableRow>
            ) : estado.politicas.map((p) => (
              <TableRow key={p.codigo}>
                <TableCell><div className="font-medium">{p.nombre}</div><div className="font-mono text-xs text-muted-foreground">{p.codigo}</div></TableCell>
                <TableCell className="max-w-64 text-sm">{resumenAlcance(p)}</TableCell>
                <TableCell><Badge variant={p.estado === 'ACTIVO' ? 'default' : 'outline'}>{p.estado}</Badge></TableCell>
                <TableCell className="text-sm">
                  {p.version}
                  <div className="text-xs text-muted-foreground">{p.versionVigente ? `Rige la ${p.versionVigente}` : 'No rige ahora'}</div>
                </TableCell>
                <TableCell className="text-xs">{fechaHora(p.vigenciaDesde)}<br />{p.vigenciaHasta ? fechaHora(p.vigenciaHasta) : 'Sin fin'}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button type="button" size="icon" variant="outline" aria-label="Editar" onClick={() => estado.setEdicion(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="outline" aria-label={p.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'} onClick={() => estado.pedirCambioEstado(p)}><Power className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="outline" aria-label="Historial" onClick={() => void estado.verHistorial(p)}><History className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
