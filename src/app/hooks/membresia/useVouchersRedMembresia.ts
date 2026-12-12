/**
 * @module
 * Carga de facturas y vouchers de la red (movido tal cual desde VouchersRedMembresia).
 * 
 * Capas y carga:
 * - Service: vouchersRedMembresiaService (GET /api/membresia/seguridad/facturas/mi-red?pagina=1&limite=100).
 * - Cuando llama: al montar, por boton y por aviso de comisiones en tiempo real. Entrega data, loading, error y cargar.
 * - Limpieza: la suscripcion la retira useComisionesRealtime. Cache: NO EXISTE.
 */
import { useCallback, useEffect, useState } from 'react';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { getMembresiaSeguridadFacturasMiRed } from '@/app/services/admin/vouchersRedMembresiaService';

export function useVouchersRedMembresia<RespuestaRed>() {
  const [data, setData] = useState<RespuestaRed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  /** Lee la red sin marcar el estado previo (nace en loading=true, error=''): seguro desde el efecto de montaje. */
  const leer = useCallback(async () => {
    try {
      const response = await getMembresiaSeguridadFacturasMiRed();
      setData(response?.data || null);
    } catch (err: unknown) {
      setError((err as { message?: string } | null)?.message || 'No fue posible consultar los vouchers de tu red.');
    } finally {
      setLoading(false);
    }
  }, []);

  /** Vuelve a consultar marcando la carga y limpiando el error. */
  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    await leer();
  }, [leer]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
    void leer();
  }, [leer]);
  // Sin polling: se vuelve a consultar cuando el servidor avisa (socket) de un cambio en comisiones/red del usuario.
  useComisionesRealtime(() => cargar());

  return { data, loading, error, cargar };
}
