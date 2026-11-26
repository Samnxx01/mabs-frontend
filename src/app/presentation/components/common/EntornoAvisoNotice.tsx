import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ENTORNO_AVISO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import type { EntornoAvisoEvent } from '@/app/realtime/realtimeEventTypes';

/** Clave de sessionStorage con el diagnóstico ya descartado, para no repetir el aviso en cada recarga de la sesión. */
const CLAVE_DESCARTADO = 'mabs:entorno-aviso-descartado';

const leerDescartado = (): string => {
  try { return sessionStorage.getItem(CLAVE_DESCARTADO) || ''; } catch { return ''; }
};
const guardarDescartado = (valor: string): void => {
  try { sessionStorage.setItem(CLAVE_DESCARTADO, valor); } catch { /* sin almacenamiento: el aviso reaparece, no es grave */ }
};

/**
 * Aviso del diagnóstico de entorno que envía el backend al arrancar (solo a superusuarios): muestra si hay URLs locales
 * en producción, dominios sin registrar en `apisdominios` o una base de datos que no corresponde al entorno.
 * Si todo coincide (`OK`) no muestra nada. Sin lógica de negocio: solo presenta lo que llega por el evento.
 * EN: Banner for the backend startup environment diagnosis (super users only); hidden when everything matches.
 */
export default function EntornoAvisoNotice(): React.ReactElement | null {
  const [aviso, setAviso] = useState<EntornoAvisoEvent | null>(null);

  useEffect(() => {
    const alRecibir = (event: Event): void => {
      const detalle = (event as CustomEvent<EntornoAvisoEvent>).detail;
      if (!detalle || detalle.nivel === 'OK' || !Array.isArray(detalle.avisos)) { setAviso(null); return; }
      if (leerDescartado() === detalle.generadoEl) return;
      setAviso(detalle);
    };
    window.addEventListener(ENTORNO_AVISO_BROWSER_EVENT, alRecibir);
    return () => window.removeEventListener(ENTORNO_AVISO_BROWSER_EVENT, alRecibir);
  }, []);

  if (!aviso) return null;

  const critico = aviso.nivel === 'CRITICO';
  const cerrar = (): void => { guardarDescartado(aviso.generadoEl); setAviso(null); };

  return (
    <aside role="alert" aria-live="assertive" className="fixed inset-x-3 top-3 z-[10000] mx-auto max-w-2xl shadow-2xl">
      <Alert variant={critico ? 'destructive' : 'warning'} className="bg-card">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {critico ? 'Revise el entorno ahora' : 'Aviso de entorno'} · {({ PRODUCCION: 'Producción', LOCAL: 'Local', QA: 'QA / Pruebas', REMOTO: 'Remoto' } as Record<string, string>)[aviso.entorno] || aviso.entorno}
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
