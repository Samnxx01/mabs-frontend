import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ClipboardList, Loader2, Plus, ReceiptText, RefreshCw, Search, Settings2, UserRoundCog } from 'lucide-react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { APPROVED_ORDERS_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'cargarVentasReferencias' | 'cargarAuditorias' | 'cargarEstadosPedido' | 'cargar' | 'onBuscar' | 'loading' | 'busqueda' | 'setBusqueda' | 'setAuditoriaOpen' | 'setVentasOpen' | 'setVentaManualOpen' | 'setTercerosOpen' | 'setEstadosOpen'>;

/** Sección de Pedidos aprobados (PedidosBarraAcciones); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosBarraAcciones({ cargarVentasReferencias, cargarAuditorias, cargarEstadosPedido, cargar, onBuscar, loading, busqueda, setBusqueda, setAuditoriaOpen, setVentasOpen, setVentaManualOpen, setTercerosOpen, setEstadosOpen }: Props) {
  return (
      <div className="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(18rem,1fr)_auto_auto_auto_auto_auto_auto] xl:items-center">
        <div className="relative min-w-0 xl:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por FAC, venta, carrito, cliente, ciudad, producto…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onBuscar()}
          />
        </div>
        <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.CREATE_MANUAL_INVOICE} className="w-full sm:w-auto" type="button" onClick={() => setVentaManualOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Factura manual
        </GovernedButton>
        <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_PAYMENT_AUDIT} className="w-full sm:w-auto" type="button" variant="outline" onClick={() => { setAuditoriaOpen(true); void cargarAuditorias({ pagina: 1 }); }}>
          <ClipboardList className="mr-2 h-4 w-4" /> Auditoría de pagos
        </GovernedButton>
        <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_REFERENCED_SALES} className="w-full sm:w-auto" type="button" variant="outline" onClick={() => { setVentasOpen(true); void cargarVentasReferencias(); }}>
          <ReceiptText className="mr-2 h-4 w-4" /> Ventas referenciadas
        </GovernedButton>
        <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.MANAGE_THIRD_PARTIES} className="w-full sm:w-auto" type="button" variant="outline" onClick={() => setTercerosOpen(true)}>
          <UserRoundCog className="mr-2 h-4 w-4" /> Terceros
        </GovernedButton>
        <Button className="w-full sm:w-auto" type="button" variant="outline" onClick={() => { setEstadosOpen(true); void cargarEstadosPedido(); }}>
          <Settings2 className="mr-2 h-4 w-4" /> Estados del pedido
        </Button>
        <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.SEARCH} className="w-full sm:w-auto" onClick={onBuscar} disabled={loading}>
          Buscar
        </GovernedButton>
        <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.REFRESH} className="w-full sm:w-auto" variant="outline" onClick={() => void cargar()} disabled={loading} aria-label="Actualizar pedidos" title="Actualizar pedidos">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </GovernedButton>
      </div>
  );
}
