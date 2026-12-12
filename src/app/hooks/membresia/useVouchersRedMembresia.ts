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

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getMembresiaSeguridadFacturasMiRed();
      setData(response?.data || null);
    } catch (err: unknown) {
      setError((err as { message?: string } | null)?.message || 'No fue posible consultar los vouchers de tu red.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);
  // Sin polling: se vuelve a consultar cuando el servidor avisa (socket) de un cambio en comisiones/red del usuario.
  useComisionesRealtime(() => cargar());

  return { data, loading, error, cargar };
}
