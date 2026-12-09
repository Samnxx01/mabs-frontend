import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';
import type { ReplicaConexionSeguimiento, ReplicaEstadoPaso } from '@/app/realtime/realtimeEventTypes';
import { ETIQUETA_ESTADO, porcentajeColeccion } from '../hooks/seguimientoReplica';

/** Icono del estado de una fase o colección. */
function IconoPaso({ estado }: { estado: ReplicaEstadoPaso }) {
  if (estado === 'OK') return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Completado" />;
  if (estado === 'ERROR') return <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-label="Con error" />;
  if (estado === 'EN_CURSO') return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-label="En curso" />;
  return <Circle className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Pendiente" />;
}

/** Barra de avance simple, accesible. */
function Barra({ valor, error = false }: { valor: number; error?: boolean }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded bg-muted" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full transition-all ${error ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${valor}%` }} />
    </div>
  );
}

/** Una BD productiva → su BD backup: línea de tiempo de fases y avance por colección. Solo pinta lo que recibe. */
export function SeguimientoConexionReplica({ conexion }: { conexion: ReplicaConexionSeguimiento }) {
  return (
    <section className="space-y-3 rounded-md border border-border bg-card p-3">
      <header className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-semibold">
          {conexion.poolName}
          {conexion.destinoPoolName && <span className="font-normal text-muted-foreground"> → {conexion.destinoPoolName}</span>}
        </h4>
        {conexion.backupDbName && <Badge variant="outline" className="font-mono text-xs">BD backup: {conexion.backupDbName}</Badge>}
        {conexion.baseNueva === true && <Badge variant="secondary">BD backup nueva</Badge>}
        {conexion.baseNueva === false && <Badge variant="outline">BD backup existente</Badge>}
        <Badge variant={conexion.estado === 'ERROR' ? 'destructive' : conexion.estado === 'OK' ? 'default' : 'secondary'}>{ETIQUETA_ESTADO[conexion.estado]}</Badge>
      </header>
      {conexion.error && <p className="text-xs text-destructive">{conexion.error}</p>}

      <ol className="space-y-1.5" aria-label="Fases de la réplica">
        {conexion.fases.map((fase) => (
          <li key={fase.codigo} className="flex items-start gap-2 text-sm">
            <IconoPaso estado={fase.estado} />
            <div className="min-w-0 flex-1">
              <span className="font-medium">{fase.etiqueta}</span>
              <span className="ml-2 text-xs text-muted-foreground">{formatearFechaHoraColombia(fase.inicio)}</span>
              {fase.detalle && <p className={`text-xs ${fase.estado === 'ERROR' ? 'text-destructive' : 'text-muted-foreground'}`}>{fase.detalle}</p>}
            </div>
          </li>
        ))}
      </ol>

      {conexion.colecciones.length > 0 && (
        <div className="max-h-72 overflow-auto rounded border border-border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-muted/95 text-left">
              <tr><th className="p-2">Colección</th><th className="p-2">Estado</th><th className="w-40 p-2">Avance</th><th className="p-2 text-right">Revisados</th><th className="p-2 text-right">Copiados</th></tr>
            </thead>
            <tbody>
              {conexion.colecciones.map((col) => {
                const avance = porcentajeColeccion(col);
                return (
                  <tr key={col.nombre} className="border-t border-border align-top">
                    <td className="p-2 font-mono">{col.nombre}</td>
                    <td className="p-2"><span className="inline-flex items-center gap-1"><IconoPaso estado={col.estado} />{ETIQUETA_ESTADO[col.estado]}</span>{col.error && <p className="mt-1 max-w-64 text-destructive">{col.error}</p>}</td>
                    <td className="p-2"><Barra valor={avance} error={col.estado === 'ERROR'} /><span className="text-muted-foreground">{avance}%</span></td>
                    <td className="p-2 text-right tabular-nums">{col.revisados}{col.totalOrigen != null ? ` / ${col.totalOrigen}` : ''}</td>
                    <td className="p-2 text-right tabular-nums">{col.copiados}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
