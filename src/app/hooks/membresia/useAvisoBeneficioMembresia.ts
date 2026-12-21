import { useEffect } from 'react';
import { toast } from 'react-toastify';
import { MEMBRESIA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import type { MembresiaInvalidadaEvent } from '@/app/realtime/realtimeEventTypes';

/** Recurso con el que el backend marca una activación por beneficio. */
const RECURSO_BENEFICIO = 'membresia-beneficio';

/**
 * Avisa con un toast, en cualquier pantalla, cada vez que un beneficio activa la membresía del usuario de la sesión.
 * Escucha el evento sin la agrupación de useMembresiaRealtime: otro cambio inmediato no debe ocultar el aviso.
 */
export function useAvisoBeneficioMembresia(): void {
  useEffect(() => {
    const avisar = (event: Event): void => {
      const { resource, eventId } = (event as CustomEvent<MembresiaInvalidadaEvent>).detail;
      if (resource !== RECURSO_BENEFICIO) return;
      toast.success('¡Tu membresía fue activada por un beneficio, sin cobro! Revisa el detalle en tu perfil.', {
        toastId: `beneficio-membresia-${eventId}`, autoClose: 8000,
      });
    };
    window.addEventListener(MEMBRESIA_BROWSER_EVENT, avisar);
    return () => window.removeEventListener(MEMBRESIA_BROWSER_EVENT, avisar);
  }, []);
}
