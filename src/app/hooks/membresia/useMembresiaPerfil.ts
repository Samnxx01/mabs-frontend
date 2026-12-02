/**
 * @module
 * Datos de la pestaña Membresía del perfil (lógica movida tal cual desde MembresiaPerfil).
 *
 * Capas y carga:
 * - Service: membershipService#getMiMembresia (GET /api/membresia/seguridad/mi-membresia).
 * - Cuándo llama: al montar y ante cada aviso de membresía en tiempo real (forzando, sin spinner).
 * - Entrega: datos, cargando y error. Dependencias: efecto sin dependencias; refrescar estable.
 * - Limpieza: ignora la respuesta si se desmonta; la suscripción la retira useMembresiaRealtime.
 * - Caché: la de getMiMembresia (4 s y petición en curso compartida).
 */
import { useCallback, useEffect, useState } from 'react';
import { getMiMembresia, type MiMembresiaData } from '@/app/services/membershipService';
import { useMembresiaRealtime } from '@/app/realtime/useMembresiaRealtime';

export function useMembresiaPerfil() {
  const [datos, setDatos] = useState<MiMembresiaData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    getMiMembresia()
      .then((resp) => { if (activo) setDatos(resp); })
      .catch(() => { if (activo) setError('No se pudo cargar tu membresía. Intenta de nuevo.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  // Tiempo real: si cambia la membresía del usuario (pago aprobado, renovación, vencimiento) se vuelve a consultar en
  // silencio, sin spinner, y se conserva lo ya mostrado si la consulta falla.
  const refrescar = useCallback(async () => {
    try {
      setDatos(await getMiMembresia(true));
      setError('');
    } catch {
      /* se deja lo que ya se ve */
    }
  }, []);
  useMembresiaRealtime(refrescar);

  return { datos, cargando, error };
}
