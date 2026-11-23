import React from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ETIQUETA_ESTADO_REPORTE, ReportesErrorTabla } from '../components/ReportesErrorTabla';
import { useReportesError } from '../hooks/useReportesError';
import type { EstadoReporte, FiltroEstadoReporte, ReporteUsuario } from '../types/reportesError.types';

const FILTROS: Array<{ value: FiltroEstadoReporte; label: string }> = [
  { value: 'TODOS', label: 'Todos los estados' },
  { value: 'NUEVO', label: ETIQUETA_ESTADO_REPORTE.NUEVO },
  { value: 'EN_REVISION', label: ETIQUETA_ESTADO_REPORTE.EN_REVISION },
  { value: 'RESUELTO', label: ETIQUETA_ESTADO_REPORTE.RESUELTO },
];

/**
 * Pantalla de administración de los reportes generados por usuarios desde el modal "Algo salió mal".
 *
 * Cada reporte trae su radicado (`RPT-AAAA-NNNNNN`), el servicio que falló, la referencia del log del servidor y lo
 * que el usuario estaba haciendo. El equipo cambia el estado (Nuevo → En revisión → Resuelto) y el usuario lo ve al
 * consultar el seguimiento con su radicado. El filtro de estado y la paginación los aplica el servidor; la búsqueda
 * por texto filtra la página cargada.
 */
export default function ReportesErrorPage(): React.ReactElement {
  const vm = useReportesError();

  const cambiarEstado = async (reporte: ReporteUsuario, estado: EstadoReporte) => {
    try {
      await vm.cambiarEstado(reporte, estado);
      toast.success(`Reporte ${reporte.radicado ?? ''} marcado como ${ETIQUETA_ESTADO_REPORTE[estado].toLowerCase()}.`.replace('  ', ' '));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo actualizar el estado del reporte.');
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold">Reportes de usuarios</h1>
        <p className="text-sm text-muted-foreground">
          Errores que los usuarios reportaron desde la aplicación. Cada uno tiene un radicado para hacerle seguimiento.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full space-y-1 sm:w-56">
          <span className="text-xs font-medium text-muted-foreground">Estado</span>
          <Select value={vm.filtroEstado} onValueChange={(v) => vm.cambiarFiltroEstado(v as FiltroEstadoReporte)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {FILTROS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full space-y-1 sm:w-80">
          <span className="text-xs font-medium text-muted-foreground">Buscar en esta página</span>
          <Input
            value={vm.busqueda}
            onChange={(e) => vm.setBusqueda(e.target.value)}
            placeholder="Radicado, módulo, servicio, descripción o referencia"
          />
        </div>
        <Button variant="outline" onClick={() => void vm.recargar()} disabled={vm.cargando}>
          {vm.cargando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Recargar
        </Button>
      </div>

      {vm.error ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar los reportes</AlertTitle>
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}

      {vm.reportesFiltrados.length === 0 && !vm.cargando && !vm.error ? (
        <p className="rounded-md border p-6 text-center text-sm text-muted-foreground" data-testid="reportes-error-vacio">
          No hay reportes con estos filtros.
        </p>
      ) : (
        <ReportesErrorTabla
          reportes={vm.reportesFiltrados}
          actualizandoId={vm.actualizandoId}
          onCambiarEstado={(reporte, estado) => void cambiarEstado(reporte, estado)}
        />
      )}

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{vm.total} reporte(s) en total</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={vm.pagina <= 1 || vm.cargando} onClick={() => vm.setPagina(vm.pagina - 1)}>
            Anterior
          </Button>
          <span>Página {vm.pagina} de {vm.totalPaginas}</span>
          <Button variant="outline" size="sm" disabled={vm.pagina >= vm.totalPaginas || vm.cargando} onClick={() => vm.setPagina(vm.pagina + 1)}>
            Siguiente
          </Button>
        </div>
      </div>
    </div>
  );
}
