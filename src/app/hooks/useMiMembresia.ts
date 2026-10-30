import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { getMiMembresia, type MiMembresiaData } from '@/app/services/membershipService';
import { useMembresiaRealtime } from '@/app/realtime/useMembresiaRealtime';

export interface EstadoMiMembresia {
  cargando: boolean;
  datos: MiMembresiaData | null;
  /** Tiene una membresía registrada pero inactiva o vencida (quien no tiene membresía no cuenta como inactivo). */
  inactiva: boolean;
}

/** Membresía del usuario de la sesión; se actualiza en silencio cuando el servidor avisa de un cambio. */
export function useMiMembresia(): EstadoMiMembresia {
  const { isAuthenticated } = useAuth();
  const [datos, setDatos] = useState<MiMembresiaData | null>(null);
  const [cargando, setCargando] = useState(isAuthenticated);

  const refrescar = useCallback(async () => {
    try {
      setDatos(await getMiMembresia());
    } catch {
      /* se conserva lo último conocido: no se bloquea ni se muestra el modal por un fallo de red */
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setDatos(null);
      setCargando(false);
      return;
    }
    setCargando(true);
    void refrescar().finally(() => setCargando(false));
  }, [isAuthenticated, refrescar]);

  useMembresiaRealtime(refrescar);

  return { cargando, datos, inactiva: Boolean(datos?.membresia) && datos?.membresia?.activa === false };
}

export default useMiMembresia;
