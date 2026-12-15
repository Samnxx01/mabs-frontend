import { RefreshCw, Rocket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActualizacionDisponible } from '@/app/hooks/useActualizacionDisponible';

export default function DeploymentUpdateNotice(): React.ReactElement | null {
  const updateAvailable = useActualizacionDisponible();

  if (!updateAvailable) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[10000] mx-auto max-w-2xl rounded-lg border border-border bg-card p-4 text-card-foreground shadow-2xl"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-primary/10 p-2 text-primary">
            <Rocket className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold">Hay una nueva actualización disponible</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Al recargar se conserva lo que escribiste, salvo contraseñas, claves y archivos, que tendrás que volver a ingresar. Guarda lo importante antes de recargar.
            </p>
          </div>
        </div>
        <Button
          type="button"
          className="shrink-0 gap-2"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="h-4 w-4" />
          Recargar ahora
        </Button>
      </div>
    </aside>
  );
}
