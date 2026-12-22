import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

  const solicitud = useRef(0);
  const cargar = useCallback(async ({ silencioso = false }: { silencioso?: boolean } = {}) => {
    const turno = ++solicitud.current;
    if (!silencioso) setLoading(true);
    try {
      const resp = await carritoService.listarMisPedidos({ limit: 100 });
      if (turno === solicitud.current) setPedidos(resp.data || []);
    } catch (error) {
      if (turno === solicitud.current && !silencioso) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar tus pedidos.');
    } finally {
      if (turno === solicitud.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    return () => { solicitud.current++; };
  }, [cargar]);
  usePedidosAprobadosRealtime(async (evento) => {
    const scopes = new Set(evento?.scopes || []);
    if (scopes.has('pedidos') || scopes.has('seguimiento-cliente')) await cargar({ silencioso: true });
  });

  const pedidosActivos = useMemo(() => pedidos.filter((pedido) => pedido.seguimiento?.activo), [pedidos]);
  const pedidosFinalizados = useMemo(() => pedidos.filter((pedido) => !pedido.seguimiento?.activo), [pedidos]);
  return { pedidos, loading, realtimeConnected, cargar, pedidosActivos, pedidosFinalizados };
}

export type { MiPedido };
