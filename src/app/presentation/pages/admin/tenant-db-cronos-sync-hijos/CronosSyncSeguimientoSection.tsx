import { Loader2, Play } from 'lucide-react';

import { porcentajeDeCorrida, resumenDeCorrida } from '@/app/services/seguimientoReplicaService';
import type { CorridaReplica } from '@/app/services/tenantDbService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { useSeguimientoReplica } from './useSeguimientoReplica';

const ETIQUETAS: Record<string, string> = {
  pendiente: 'Pendiente',
  en_curso: 'En curso',
  completada: 'Completada',
  con_errores: 'Con errores',
  fallida: 'Fallida',
  sin_origenes: 'Sin conexiones para replicar',
};

const fecha = (valor: string | null) => (valor ? new Date(valor).toLocaleString('es-CO') : '—');

const encabezado = (c: CorridaReplica) =>
  `${ETIQUETAS[c.estado]} · ${c.disparador === 'cron' ? 'Programada' : 'Manual'} · modo ${c.modo}`;

function Barra({ porcentaje }: { porcentaje: number }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={porcentaje}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-muted"
    >
      <div className="h-full bg-primary transition-all" style={{ width: `${porcentaje}%` }} />
    </div>
  );
}

function Corrida({ corrida }: { corrida: CorridaReplica }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="font-medium">{encabezado(corrida)}</span>
        <span>{porcentajeDeCorrida(corrida)}%</span>
      </div>
      <Barra porcentaje={porcentajeDeCorrida(corrida)} />
      <p className="text-xs text-muted-foreground">{corrida.mensaje} · {resumenDeCorrida(corrida)}</p>
      <p className="text-xs text-muted-foreground">Inicio: {fecha(corrida.iniciadaEl)} · Fin: {fecha(corrida.finalizadaEl)}</p>
      {corrida.conexiones.map((c) => (
        <div key={c.configId} className="space-y-1 rounded-md border px-3 py-2 text-xs">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-medium">{c.nombre}: {c.origen} → {c.respaldo}</span>
            <span>{ETIQUETAS[c.estado]}</span>
          </div>
          <p>{c.procesadas}/{c.totalColecciones ?? '—'} colecciones · {c.documentosCopiados} documentos copiados · {c.fallidas} con error</p>
          {c.coleccionActual && (
            <p className="font-mono text-muted-foreground">Copiando {c.coleccionActual} ({c.documentosColeccionActual} documentos)</p>
          )}
          {c.errores.map((e, i) => (
            <p key={`${e.coleccion}-${i}`} className="text-destructive">{e.coleccion ? `${e.coleccion}: ` : ''}{e.error}</p>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Seguimiento de la réplica hijo → padre y botón para lanzarla sin esperar al cron. */
export function CronosSyncSeguimientoSection({ disabled }: { disabled: boolean }) {
  const { actual, historial, error, iniciando, lanzar } = useSeguimientoReplica();
  const ocupado = iniciando || actual?.estado === 'en_curso';

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Seguimiento de la sincronización hijo → padre</CardTitle>
        <CardDescription>
          «Sincronizar ahora» usa la configuración guardada: guarda tus cambios antes. El seguimiento se reinicia si se reinicia el servidor.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button type="button" onClick={() => void lanzar()} disabled={disabled || ocupado}>
          {ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
          {ocupado ? 'Sincronizando…' : 'Sincronizar ahora'}
        </Button>
        {error && <p className="text-xs text-destructive">{error}</p>}
        {actual ? <Corrida corrida={actual} /> : <p className="text-xs text-muted-foreground">Aún no hay corridas desde que arrancó el servidor.</p>}
        {historial.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-medium">Corridas anteriores</p>
            {historial.map((c) => (
              <p key={c.id} className="text-xs text-muted-foreground">{fecha(c.iniciadaEl)} · {encabezado(c)} · {resumenDeCorrida(c)}</p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
