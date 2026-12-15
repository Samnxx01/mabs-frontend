import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import carritoService from "@/app/services/carritoService";
import { usePedidosAprobadosRealtime } from "@/app/realtime/usePedidosAprobadosRealtime";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";

/** Estado y efectos de HistorialPedidosCliente; conserva orden, consultas y mensajes de la vista original. */
type MiPedido = Awaited<ReturnType<typeof carritoService.listarMisPedidos>>['data'][number];

/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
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

  const pedidosActivos = useMemo(() => pedidos.filter((pedido) => pedido.seguimiento?.activo), [pedidos]);
  const pedidosFinalizados = useMemo(() => pedidos.filter((pedido) => !pedido.seguimiento?.activo), [pedidos]);
  return { pedidos, loading, realtimeConnected, cargar, pedidosActivos, pedidosFinalizados };
}

export type { MiPedido };
