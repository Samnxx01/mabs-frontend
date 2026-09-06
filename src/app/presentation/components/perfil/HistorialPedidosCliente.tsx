import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Calendar, Check, Clock3, Loader2, Package, Radio, Truck } from 'lucide-react';
import carritoService from '@/app/services/carritoService';
import { usePedidosAprobadosRealtime } from '@/app/realtime/usePedidosAprobadosRealtime';
import { useRealtimeConnectionStatus } from '@/app/realtime/useRealtimeConnectionStatus';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type MiPedido = Awaited<ReturnType<typeof carritoService.listarMisPedidos>>['data'][number];

const formatMoneda = (value: number, moneda: string): string => new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: moneda || 'COP',
  minimumFractionDigits: 0,
}).format(value || 0);

const formatFecha = (value?: string | null): string => value
  ? formatearFechaHoraColombia(value)
  : 'Sin fecha';

function PedidoCard({ pedido }: { pedido: MiPedido }): React.ReactElement {
  const seguimiento = pedido.seguimiento;
  const actual = seguimiento?.estadoActual;
  const ruta = [...(seguimiento?.rutaEstados || [])]
    .filter((estado) => estado.activo)
    .sort((a, b) => a.orden - b.orden);

  return (
    <article className="rounded-lg border border-border bg-background/70 p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{pedido.facturaId || pedido.ventaReferencia || 'Pedido confirmado'}</span>
            <Badge
              variant="outline"
              style={{ borderColor: actual?.color || '#64748B', color: actual?.color || '#64748B' }}
            >
              {actual?.nombre || 'Pedido aprobado'}
            </Badge>
            {seguimiento?.activo ? <Badge variant="secondary">Activo</Badge> : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Pedido: {pedido.ventaReferencia || pedido.id} · {formatFecha(pedido.fechaPedido)}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="font-bold text-primary">{formatMoneda(pedido.total, pedido.moneda)}</p>
          <p className="text-xs text-muted-foreground">{pedido.cantidadItems} producto(s)</p>
        </div>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {ruta.map((estado) => {
          const completado = Number(estado.orden) <= Number(actual?.orden || 0);
          const esActual = estado.codigo === actual?.codigo;
          return (
            <div key={estado.codigo} className="relative rounded-md border border-border px-3 py-3">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                  style={completado ? { backgroundColor: estado.color, borderColor: estado.color, color: '#fff' } : undefined}
                >
                  {completado ? <Check className="h-4 w-4" /> : <Clock3 className="h-4 w-4 text-muted-foreground" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{estado.nombre}</p>
                  <p className="text-[11px] text-muted-foreground">{esActual ? 'Estado actual' : completado ? 'Completado' : 'Pendiente'}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 border-t border-border pt-4 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Productos</p>
          <div className="space-y-1 text-sm">
            {pedido.items.map((item, index) => (
              <div key={`${item.sku || item.nombre}-${index}`} className="flex justify-between gap-3">
                <span>{item.nombre} × {item.cantidad}</span>
                <span className="text-muted-foreground">{item.sku || ''}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actividad</p>
          <div className="max-h-32 space-y-2 overflow-auto pr-1 text-xs">
            {[...(seguimiento?.historial || [])].reverse().map((evento, index) => (
              <div key={`${evento.codigo}-${evento.fecha}-${index}`} className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: evento.color }} />
                <span><strong>{evento.nombre}</strong> · {formatFecha(evento.fecha)}{evento.observacion ? ` · ${evento.observacion}` : ''}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function HistorialPedidosCliente(): React.ReactElement {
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

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
            <Package className="h-5 w-5 text-primary" /> Seguimiento de pedidos
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Consulta el avance informado por administración desde la aprobación hasta el despacho.</p>
        </div>
        <Badge variant="outline" className={realtimeConnected ? 'border-emerald-500 text-emerald-700' : 'border-amber-500 text-amber-700'}>
          <Radio className={`mr-1 h-3 w-3 ${realtimeConnected ? 'animate-pulse' : ''}`} /> En vivo
        </Badge>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading ? (
          <div className="py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />Cargando pedidos…</div>
        ) : pedidos.length === 0 ? (
          <div className="rounded-md border border-dashed border-border py-12 text-center text-muted-foreground">
            <Truck className="mx-auto mb-2 h-8 w-8" />Aún no tienes pedidos facturados.
          </div>
        ) : (
          <>
            {pedidosActivos.length > 0 && (
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 font-semibold"><Truck className="h-4 w-4 text-primary" /> Pedidos activos ({pedidosActivos.length})</h3>
                {pedidosActivos.map((pedido) => <PedidoCard key={pedido.id} pedido={pedido} />)}
              </section>
            )}
            {pedidosFinalizados.length > 0 && (
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 font-semibold"><Calendar className="h-4 w-4 text-primary" /> Historial ({pedidosFinalizados.length})</h3>
                {pedidosFinalizados.map((pedido) => <PedidoCard key={pedido.id} pedido={pedido} />)}
              </section>
            )}
          </>
        )}
        <Button type="button" variant="outline" size="sm" onClick={() => void cargar()} disabled={loading}>Actualizar</Button>
      </CardContent>
    </Card>
  );
}
