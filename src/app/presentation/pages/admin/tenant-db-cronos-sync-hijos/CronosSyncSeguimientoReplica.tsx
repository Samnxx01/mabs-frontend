import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';
import { formatearDuracionReplica } from '@/app/hooks/replicaCronMensajes';
import { ETIQUETA_ESTADO, estadoEfectivo, porcentajeEjecucion } from '../hooks/seguimientoReplica';
import { useSeguimientoReplica, type SeguimientoReplicaEstado } from '../hooks/useSeguimientoReplica';
import { SeguimientoConexionReplica } from './SeguimientoConexionReplica';

interface Props {
  /** Corrida que trajo la API al cargar la pantalla (la activa o, si no hay, la última guardada). */
  inicial: SeguimientoReplicaEstado | null;
}

/**
 * Seguimiento de la réplica hijo → padre: desde que se planifica cada conexión y se prepara la BD backup hasta que se copia
 * cada colección. Se actualiza en vivo por socket mientras corre el cron y, al recargar, muestra la última corrida guardada.
 */
export function CronosSyncSeguimientoReplica({ inicial }: Props) {
  const { run, viva } = useSeguimientoReplica(inicial);

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4" aria-labelledby="titulo-seguimiento-replica">
      <header className="flex flex-wrap items-center gap-2">
        <Activity className="h-4 w-4 text-primary" />
        <h3 id="titulo-seguimiento-replica" className="text-sm font-semibold">Seguimiento de la réplica hijo → padre</h3>
        {run && <Badge variant={run.estado === 'ERROR' ? 'destructive' : 'secondary'}>{ETIQUETA_ESTADO[estadoEfectivo(run, viva)]}</Badge>}
      </header>

      {!run && (
        <p className="text-sm text-muted-foreground">
          Aún no hay ejecuciones registradas. Cuando el cron corra verás aquí, en vivo, cada paso: validación, creación o reutilización de la BD backup y la copia de cada colección.
        </p>
      )}

      {run && (
        <>
          <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div><dt className="text-muted-foreground">Inicio</dt><dd>{formatearFechaHoraColombia(run.inicio)}</dd></div>
            <div><dt className="text-muted-foreground">Fin</dt><dd>{run.fin ? formatearFechaHoraColombia(run.fin) : '—'}</dd></div>
            <div><dt className="text-muted-foreground">Duración</dt><dd>{run.duracionMs != null ? formatearDuracionReplica(run.duracionMs) : 'en curso'}</dd></div>
            <div><dt className="text-muted-foreground">Modo</dt><dd>{run.modo === 'full' ? 'Completa (full)' : 'Incremental'}</dd></div>
          </dl>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{run.resumen.coleccionesOk} de {run.resumen.colecciones} colecciones · {run.resumen.documentosCopiados} documentos copiados{run.resumen.coleccionesError > 0 ? ` · ${run.resumen.coleccionesError} con error` : ''}</span>
              <span>{porcentajeEjecucion(run)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded bg-muted" role="progressbar" aria-valuenow={porcentajeEjecucion(run)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-primary transition-all" style={{ width: `${porcentajeEjecucion(run)}%` }} />
            </div>
          </div>

          {run.error && <p className="text-xs text-destructive">{run.error}</p>}
          {run.conexiones.map((conexion, i) => <SeguimientoConexionReplica key={`${conexion.poolName}-${i}`} conexion={conexion} />)}
        </>
      )}
    </section>
  );
}
