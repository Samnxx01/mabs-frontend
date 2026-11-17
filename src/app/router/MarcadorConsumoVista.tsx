import { useLayoutEffect, type ReactNode } from 'react';
import { registrarConsumidor } from '@/app/services/grabadoraEndpoints';

/** Registra el consumidor real antes de que los efectos de la página soliciten APIs. */
export default function MarcadorConsumoVista({ componente, ruta, enabled = true, children }: {
  componente: string; ruta?: string; enabled?: boolean; children: ReactNode;
}) {
  useLayoutEffect(() => {
    if (!enabled) return;
    return registrarConsumidor(componente, ruta ? `/${ruta.replace(/^\/+/, '')}` : null);
  }, [componente, ruta, enabled]);
  return <>{children}</>;
}
