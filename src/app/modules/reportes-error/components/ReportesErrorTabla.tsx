import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { idDeReporte } from '../hooks/useReportesError';
import type { EstadoReporte, ReporteUsuario, SeveridadReporte } from '../types/reportesError.types';

export const ETIQUETA_ESTADO_REPORTE: Record<EstadoReporte, string> = {
  NUEVO: 'Nuevo',
  EN_REVISION: 'En revisión',
  RESUELTO: 'Resuelto',
};

const VARIANTE_SEVERIDAD: Record<SeveridadReporte, 'destructive' | 'secondary' | 'outline'> = {
  ALTA: 'destructive',
  MEDIA: 'secondary',
  BAJA: 'outline',
};

const ESTADOS: EstadoReporte[] = ['NUEVO', 'EN_REVISION', 'RESUELTO'];

const formatearFecha = (valor?: string): string => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? '—' : fecha.toLocaleString();
};

interface ReportesErrorTablaProps {
  reportes: ReporteUsuario[];
  /** Id del reporte cuyo estado se está guardando (deshabilita su selector). */
  actualizandoId: string | null;
  onCambiarEstado: (reporte: ReporteUsuario, estado: EstadoReporte) => void;
}

/**
 * Tabla de reportes de error enviados por usuarios: radicado, fecha, severidad, servicio que falló,
 * lo que el usuario estaba haciendo y selector para cambiar el estado del seguimiento.
 */
export function ReportesErrorTabla({ reportes, actualizandoId, onCambiarEstado }: ReportesErrorTablaProps): React.ReactElement {
  return (
    <div className="overflow-x-auto rounded-md border">
      <Table data-testid="tabla-reportes-error">
        <TableHeader>
          <TableRow>
            <TableHead>Radicado</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead>Severidad</TableHead>
            <TableHead>Servicio</TableHead>
            <TableHead className="min-w-[18rem]">Qué hacía el usuario</TableHead>
            <TableHead>Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reportes.map((reporte) => {
            const id = idDeReporte(reporte);
            return (
              <TableRow key={id || `${reporte.createdAt}-${reporte.requestId}`}>
                <TableCell className="align-top">
                  <div className="font-mono text-sm font-semibold">{reporte.radicado ?? '— (sin radicado)'}</div>
                  {reporte.firma ? <div className="font-mono text-[11px] text-muted-foreground">{reporte.firma}</div> : null}
                </TableCell>
                <TableCell className="align-top text-sm">{formatearFecha(reporte.createdAt)}</TableCell>
                <TableCell className="align-top">
                  <Badge variant={VARIANTE_SEVERIDAD[reporte.severidad] ?? 'secondary'}>{reporte.severidad}</Badge>
                </TableCell>
                <TableCell className="align-top text-sm">
                  <div className="font-medium">{reporte.modulo || reporte.ruta || '—'}</div>
                  <div className="break-all font-mono text-xs text-muted-foreground">
                    {reporte.metodo} {reporte.endpoint} ({reporte.status})
                  </div>
                  {reporte.requestId ? (
                    <div className="break-all font-mono text-[11px] text-muted-foreground">ref: {reporte.requestId}</div>
                  ) : null}
                </TableCell>
                <TableCell className="align-top text-sm">
                  <p className="whitespace-pre-wrap break-words">{reporte.descripcionUsuario}</p>
                  {reporte.mensajeServidor ? (
                    <p className="mt-1 break-words text-xs text-muted-foreground">Servidor: {reporte.mensajeServidor}</p>
                  ) : null}
                  {reporte.origen === 'SISTEMA' ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ocurrencias: {reporte.ocurrencias ?? 1} · última: {formatearFecha(reporte.ultimaOcurrenciaEn)}
                    </p>
                  ) : null}
                  {reporte.logServidor ? (
                    <details className="mt-1 text-xs">
                      <summary className="cursor-pointer font-medium">Ver log del servidor</summary>
                      <pre className="mt-1 max-h-64 max-w-[32rem] overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-2 font-mono text-[11px]">{reporte.logServidor}</pre>
                    </details>
                  ) : null}
                </TableCell>
                <TableCell className="align-top">
                  <Select
                    value={reporte.estado}
                    onValueChange={(valor) => onCambiarEstado(reporte, valor as EstadoReporte)}
                    disabled={actualizandoId === id}
                  >
                    <SelectTrigger className="w-36" aria-label={`Estado del reporte ${reporte.radicado ?? id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS.map((estado) => (
                        <SelectItem key={estado} value={estado}>{ETIQUETA_ESTADO_REPORTE[estado]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
