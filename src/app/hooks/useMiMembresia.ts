import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { getMiMembresia, type MiMembresiaData } from '@/app/services/membershipService';
import { useMembresiaRealtime } from '@/app/realtime/useMembresiaRealtime';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';

export interface EstadoMiMembresia {
  cargando: boolean;
  datos: MiMembresiaData | null;
  /**
   * Debe renovar: membresía registrada pero inactiva o vencida, y con rol global o corporativo. Quien no tiene membresía
   * o solo tiene el rol base no cuenta como inactivo.
   */
  inactiva: boolean;
}

/**
 * Membresía del usuario de la sesión; se actualiza en silencio cuando el servidor avisa de un cambio.
 * Capas y carga: membershipService#getMiMembresia al montar con sesion y ante avisos de membresia o gobernanza. Entrega cargando, datos e inactiva. Limpia las suscripciones (en los hooks de realtime).
 */
export function useMiMembresia(): EstadoMiMembresia {
  const { isAuthenticated } = useAuth();
  const [datos, setDatos] = useState<MiMembresiaData | null>(null);
  const [cargando, setCargando] = useState(isAuthenticated);

  const refrescar = useCallback(async (forzar = false) => {
    try {
      setDatos(await getMiMembresia(forzar));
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
    void refrescar(false).finally(() => setCargando(false));
  }, [isAuthenticated, refrescar]);

  // Los eventos del servidor piden el estado actual (ignoran la copia corta); las instancias que reciben el mismo evento comparten la petición.
  const refrescarPorEvento = useCallback(() => refrescar(true), [refrescar]);
  useMembresiaRealtime(refrescarPorEvento);
  useGobernanzaRealtime(refrescarPorEvento);

  const membresia = datos?.membresia;
  return { cargando, datos, inactiva: Boolean(membresia) && membresia?.activa === false && membresia?.requiereRenovacion === true && membresia?.pagoOpcional !== true };
}

export default useMiMembresia;
