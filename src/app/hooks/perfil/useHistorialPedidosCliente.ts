import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import carritoService from '@/app/services/carritoService';
import { usePedidosAprobadosRealtime } from '@/app/realtime/usePedidosAprobadosRealtime';
import { useRealtimeConnectionStatus } from '@/app/realtime/useRealtimeConnectionStatus';
import { clasificarPedidos, type MiPedido } from '@/app/services/historialPedidosCliente';

/**
 * Pedidos del cliente con recarga en vivo (silenciosa) al cambiar pedidos o su seguimiento.
 * @returns Pedidos clasificados, carga, estado de la conexión y recarga manual.
 */
export function useHistorialPedidosCliente() {
  const [pedidos, setPedidos] = useState<MiPedido[]>([]);
  const [loading, setLoading] = useState(true);
  const realtimeConnected = useRealtimeConnectionStatus();

  const cargar = useCallback(async ({ silencioso = false }: { silencioso?: boolean } = {}) => {
    if (!silencioso) setLoading(true);
    try {
      const resp = await carritoService.listarMisPedidos({ limit: 100 });
      setPedidos(resp.data || []);
    } catch (error) {
      if (!silencioso) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar tus pedidos.');
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);
  usePedidosAprobadosRealtime(async (evento) => {
    const scopes = new Set(evento?.scopes || []);
    if (scopes.has('pedidos') || scopes.has('seguimiento-cliente')) await cargar({ silencioso: true });
  });

  const { activos, finalizados } = useMemo(() => clasificarPedidos(pedidos), [pedidos]);

  return {
    pedidos,
    pedidosActivos: activos,
    pedidosFinalizados: finalizados,
    loading,
    realtimeConnected,
    cargar,
  };
}
