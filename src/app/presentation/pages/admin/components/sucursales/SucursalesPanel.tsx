import { History, Pencil, Plus, Power } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Precarga from '@/app/presentation/components/common/Precarga';
import { useSucursales } from '../hooks/useSucursales';
import { useNuevoPuntoVenta } from '../hooks/useNuevoPuntoVenta';
import NuevoPuntoVentaModal from './NuevoPuntoVentaModal';
import { fechaHora } from '../cajas/cajasUtils';
import AsignacionPuntosVenta from './AsignacionPuntosVenta';
import SucursalModal from './SucursalModal';
import SucursalDialogos from './SucursalDialogos';
import { nombresBodegas } from './sucursalUtils';

/** Parametrización de sucursales (unidad organizativa, distinta de la bodega) y sus puntos de venta. */
export default function SucursalesPanel({ alCambiar }: { alCambiar: () => Promise<void> }) {
  const estado = useSucursales(alCambiar);
  const nuevoPuntoVenta = useNuevoPuntoVenta(estado.refrescar);
  if (estado.cargando) return <Precarga mensaje="Cargando sucursales" />;
  return (
    <div className="space-y-4">
      {estado.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{estado.error}</div> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={nuevoPuntoVenta.abrir}><Plus className="h-4 w-4" />Nuevo punto de venta</Button>
        <Button type="button" size="sm" onClick={() => estado.setEdicion(null)}><Plus className="h-4 w-4" />Nueva sucursal</Button>
      </div>
      <div className="overflow-x-auto rounded-md border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sucursal</TableHead><TableHead>Ubicación</TableHead><TableHead>Bodegas</TableHead><TableHead>Estado</TableHead>
              <TableHead>Versión</TableHead><TableHead>Vigencia</TableHead><TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {estado.sucursales.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">Aún no hay sucursales.</TableCell></TableRow>
            ) : estado.sucursales.map((s) => (
              <TableRow key={s.codigo}>
                <TableCell>
                  <div className="font-medium">{s.nombre}</div><div className="font-mono text-xs text-muted-foreground">{s.codigo}</div>
                  <div className="text-xs text-muted-foreground">{s.corporativoNombre || 'Sin corporativo'}</div>
                </TableCell>
                <TableCell className="text-sm">{s.direccion || '—'}<div className="text-xs text-muted-foreground">{s.ciudad}</div></TableCell>
                <TableCell className="max-w-48 text-sm">{nombresBodegas(s)}</TableCell>
                <TableCell>
                  <Badge variant={s.estado === 'ACTIVO' ? 'default' : 'outline'}>{s.estado}</Badge>
                  <div className="text-xs text-muted-foreground">{s.operativa ? 'Operativa' : 'No operativa'}</div>
                </TableCell>
                <TableCell className="text-sm">{s.version}</TableCell>
                <TableCell className="text-xs">{fechaHora(s.vigenciaDesde)}<br />{s.vigenciaHasta ? fechaHora(s.vigenciaHasta) : 'Sin fin'}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button type="button" size="icon" variant="outline" aria-label="Editar" onClick={() => estado.setEdicion(s)}><Pencil className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="outline" aria-label={s.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'} onClick={() => estado.pedirCambio({ tipo: 'estado', sucursal: s })}><Power className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="outline" aria-label="Historial" onClick={() => void estado.verHistorial(s)}><History className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <AsignacionPuntosVenta estado={estado} />
      {estado.edicion !== undefined ? (
        <SucursalModal sucursal={estado.edicion} bodegas={estado.bodegas} corporativo={estado.corporativo} onClose={() => estado.setEdicion(undefined)} onSaved={estado.alGuardar} />
      ) : null}
      <SucursalDialogos estado={estado} />
      <NuevoPuntoVentaModal estado={nuevoPuntoVenta} sucursales={estado.sucursales} bodegas={estado.bodegas} />
    </div>
  );
}
