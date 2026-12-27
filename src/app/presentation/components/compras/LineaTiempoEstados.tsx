/**
 * Línea de tiempo de `historialEstados` (§12.3 punto 1). Presentación pura: recibe eventos ya formateados.
 * EN: Status-history timeline.
 */
import { EstadoBadge } from './CompraUi';

export interface EventoLinea {
  clave: string;
  hacia: string;
  accionTexto: string;
  fechaTexto: string;
  detalle?: string;
  /** Nombre de quien ejecutó la acción (auditoría: solo nombre). */
  usuario?: string;
}

export function LineaTiempoEstados({ eventos }: { eventos: EventoLinea[] }): React.ReactElement {
  if (!eventos.length) return <p className="text-sm text-muted-foreground">Sin movimientos registrados.</p>;
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {eventos.map((e) => (
        <li key={e.clave} className="relative">
          <span className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-full bg-primary" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <EstadoBadge codigo={e.hacia} />
            <span className="font-medium">{e.accionTexto}</span>
            <span className="text-muted-foreground">{e.fechaTexto}</span>
            {e.usuario ? <span className="text-muted-foreground">· por <span className="font-medium text-foreground">{e.usuario}</span></span> : null}
          </div>
          {e.detalle ? <p className="text-xs text-muted-foreground">{e.detalle}</p> : null}
        </li>
      ))}
    </ol>
  );
}
