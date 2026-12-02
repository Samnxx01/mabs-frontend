import { useSocketConectado } from '@/app/hooks/useSocketConectado';

/** Indica si el socket de tiempo real esta conectado (colores de la paleta parametrizada). */
export function RealtimeBadge() {
  const conectado = useSocketConectado();

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2 py-0.5 text-xs font-medium text-foreground"
      title={conectado ? 'Socket conectado: los cambios se reflejan al instante' : 'Sin conexion en tiempo real'}
    >
      <span className={`h-2 w-2 rounded-full ${conectado ? 'animate-pulse bg-accent' : 'bg-muted'}`} />
      {conectado ? 'En vivo' : 'Sin conexión'}
    </span>
  );
}
