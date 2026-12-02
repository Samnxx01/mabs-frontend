/**
 * Precargado común de las pantallas dinámicas. Solo props y markup; usa los tokens de la paleta parametrizable,
 * así respeta los colores del tenant y el modo oscuro.
 *
 * - `pagina`: mientras se descarga o consulta una vista completa (indicador + silueta del contenido).
 * - `seccion`: mientras carga un bloque dentro de una vista ya visible (tarjeta, panel, tabla).
 * - `linea`: dentro de botones, selects o frases; hereda color y tamaño del texto y solo usa `span`.
 */
import type { ReactElement } from 'react';

interface PrecargaProps {
  variante?: 'pagina' | 'seccion' | 'linea';
  mensaje?: string;
  className?: string;
}

/** Bloque de silueta con un brillo que lo recorre; sin movimiento si el sistema pide reducirlo. */
export function Silueta({ className = '' }: { className?: string }): ReactElement {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-muted ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-precarga-brillo bg-gradient-to-r from-transparent via-background/70 to-transparent motion-reduce:hidden" />
    </div>
  );
}

function Indicador({ grande = false }: { grande?: boolean }): ReactElement {
  const lado = grande ? 'h-14 w-14' : 'h-9 w-9';
  return (
    <span className={`relative flex shrink-0 items-center justify-center ${lado}`} aria-hidden="true">
      <span className="absolute inset-0 rounded-full border-[3px] border-primary/15" />
      <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-primary motion-reduce:animate-none" />
      <span className={`animate-pulse rounded-full bg-primary/70 ${grande ? 'h-4 w-4' : 'h-2.5 w-2.5'}`} />
    </span>
  );
}

export default function Precarga({ variante = 'pagina', mensaje = 'Cargando', className = '' }: PrecargaProps): ReactElement {
  if (variante === 'linea') {
    return (
      <span role="status" className={`inline-flex items-center gap-2 align-middle ${className}`}>
        <span aria-hidden="true" className="h-[1em] w-[1em] shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70 motion-reduce:animate-none" />
        <span className="animate-pulse motion-reduce:animate-none">{mensaje}…</span>
      </span>
    );
  }

  if (variante === 'seccion') {
    return (
      <div role="status" aria-live="polite" className={`flex w-full animate-in flex-col items-center justify-center gap-3 px-4 py-8 fade-in duration-500 ${className}`}>
        <Indicador />
        <p className="text-sm font-medium text-muted-foreground">{mensaje}…</p>
        <div className="w-full max-w-xs space-y-2" aria-hidden="true">
          <Silueta className="h-2.5 w-full" />
          <Silueta className="mx-auto h-2.5 w-2/3" />
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className={`mx-auto min-h-[70vh] w-full max-w-6xl animate-in space-y-8 px-4 py-8 fade-in duration-500 sm:px-6 ${className}`}>
      <div className="flex flex-col items-center gap-3 text-center">
        <Indicador grande />
        <p className="text-base font-semibold text-foreground">{mensaje}…</p>
        <p className="text-sm text-muted-foreground">Estamos preparando el contenido.</p>
      </div>

      <div className="space-y-6" aria-hidden="true">
        <div className="flex items-center justify-between gap-4">
          <Silueta className="h-7 w-48 max-w-[60%]" />
          <Silueta className="h-9 w-28" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm ${i > 0 ? 'hidden sm:block' : ''} ${i === 2 ? 'sm:hidden lg:block' : ''}`}>
              <Silueta className="h-32 w-full rounded-xl" />
              <Silueta className="h-4 w-3/4" />
              <Silueta className="h-3 w-1/2" />
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <Silueta className="h-10 w-full" />
          <Silueta className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
