import { X } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAvisoEntorno } from '@/app/hooks/useAvisoEntorno';

/**
 * Aviso del diagnóstico de entorno que envía el backend (solo a superusuarios). Solo presenta: cuándo mostrarlo y
 * recordarlo como descartado lo decide `useAvisoEntorno`.
 * EN: Presentation-only banner for the backend environment diagnosis.
 */
export default function EntornoAvisoNotice(): React.ReactElement | null {
  const { aviso, critico, etiquetaEntorno, cerrar } = useAvisoEntorno();

  if (!aviso) return null;

  return (
    <aside role="alert" aria-live="assertive" className="fixed inset-x-3 top-3 z-[10000] mx-auto max-w-2xl shadow-2xl">
      <Alert variant={critico ? 'destructive' : 'warning'} className="bg-card">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {critico ? 'Revise el entorno ahora' : 'Aviso de entorno'} · {etiquetaEntorno}
            </p>
            <ul className="list-disc space-y-0.5 pl-5">
              {aviso.avisos.map((a) => <li key={a.codigo + a.mensaje}>{a.mensaje}</li>)}
            </ul>
          </div>
          <Button type="button" size="icon" variant="ghost" aria-label="Cerrar aviso de entorno" onClick={cerrar}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </Alert>
    </aside>
  );
}
