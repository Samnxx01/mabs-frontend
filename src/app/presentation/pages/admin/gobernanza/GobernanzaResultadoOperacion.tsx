import React, { useMemo } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { construirResultadoOperacion } from '@/app/services/gobernanza/resultadoOperacionVista';
import type { OpcionAltaTenant } from '@/app/services/gobernanza/altaTenantResultadoVista';
import { FilasResultado } from './FilasResultado';

type Props = {
  /** Texto JSON con la respuesta del endpoint. */
  respuesta: string | null | undefined;
  selects: Record<string, OpcionAltaTenant[]>;
};

const TONOS = {
  progreso: { borde: 'border-border', fondo: 'bg-muted/50', icono: <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-muted-foreground" aria-hidden /> },
  exito: { borde: 'border-success/30', fondo: 'bg-success/10', icono: <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden /> },
  error: { borde: 'border-destructive/40', fondo: 'bg-destructive/10', icono: <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden /> },
};

/** Resultado legible de una operación de Gobernanza; el JSON queda plegado como detalle técnico. */
export function GobernanzaResultadoOperacion({ respuesta, selects }: Props): React.ReactElement {
  const vista = useMemo(() => construirResultadoOperacion(respuesta, selects), [respuesta, selects]);

  if (!vista) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
        El resultado de la operación aparecerá aquí.
      </p>
    );
  }

  const tono = TONOS[vista.tipo];
  return (
    <section
      role={vista.tipo === 'error' ? 'alert' : 'status'}
      className={`overflow-hidden rounded-lg border bg-card text-card-foreground ${tono.borde}`}
    >
      <div className={`flex flex-wrap items-start gap-3 px-4 py-3 ${tono.fondo}`}>
        {tono.icono}
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-foreground">{vista.mensaje}</p>
          {vista.codigo ? <p className="mt-0.5 font-mono text-xs text-muted-foreground">{vista.codigo}</p> : null}
        </div>
        {vista.activo === null ? null : (
          <Badge variant={vista.activo ? 'default' : 'destructive'} className="shrink-0">{vista.activo ? 'Activo' : 'Inactivo'}</Badge>
        )}
      </div>

      {vista.filas.length ? (
        <div className="px-4 py-4"><FilasResultado filas={vista.filas} /></div>
      ) : null}

      {vista.detalle ? (
        <details key={vista.detalle} open={vista.detalleAbierto} className="border-t border-border px-4 py-2">
          <summary className="cursor-pointer py-1 text-xs text-muted-foreground hover:text-foreground">Detalle técnico</summary>
          <pre className="mt-2 max-h-48 overflow-auto rounded-md border border-border bg-muted/50 p-3 text-xs text-foreground">{vista.detalle}</pre>
        </details>
      ) : null}
    </section>
  );
}
