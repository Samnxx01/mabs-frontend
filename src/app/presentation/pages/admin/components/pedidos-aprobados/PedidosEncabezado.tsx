import { toast } from 'react-toastify';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, Radio, UserRoundCog } from 'lucide-react';
import { reconectarSocket } from '@/app/socket/socketService';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { APPROVED_ORDERS_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { PedidosHelpButton } from './PedidosPartes';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'realtimeConnected' | 'setAlcanceOpen' | 'total'>;

/** Sección de Pedidos aprobados (PedidosEncabezado); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosEncabezado({ realtimeConnected, setAlcanceOpen, total }: Props) {
  return (
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Package className="h-7 w-7 text-primary" />
            Pedidos aprobados
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Facturas confirmadas (colección invoice) con detalle del carrito, pago Wompi e inventario.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <Button type="button" variant="outline" size="sm" onClick={() => setAlcanceOpen(true)}><UserRoundCog className="mr-2 h-4 w-4" />Dar alcance SA / TG</Button>
          <GovernedButton
            actionId={APPROVED_ORDERS_ACTION_IDS.REALTIME_STATUS}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (!realtimeConnected) reconectarSocket();
              toast.info(realtimeConnected ? 'Visualización de pedidos en tiempo real activa.' : 'Conexión en tiempo real inactiva. Intentando reconectar...');
            }}
            className={realtimeConnected ? 'h-9 border-emerald-500 text-emerald-700' : 'h-9 border-amber-500 text-amber-700'}
            title={realtimeConnected ? 'Pedidos sincronizados en tiempo real' : 'Reconectar visualización en tiempo real'}
          >
            <Radio className={`mr-2 h-4 w-4 ${realtimeConnected ? 'animate-pulse' : ''}`} />
            <span className="hidden lg:inline">Visualización en tiempo real</span>
          </GovernedButton>
          <PedidosHelpButton
            actionId={APPROVED_ORDERS_ACTION_IDS.HELP}
            id="ayuda-pedidos-aprobados"
            title="Pedidos aprobados"
            description="Consulta facturas confirmadas y verifica su relación con el pago, el cliente y el inventario."
            items={['Busca por factura, venta, carrito, cliente, ciudad o producto.', 'Abre una fila para revisar precios, margen y kardex.', 'Visualiza o descarga el comprobante desde las acciones de factura.']}
          />
          <Badge variant="secondary" className="w-fit px-3 py-1 text-sm">
            {total} pedido{total === 1 ? '' : 's'}
          </Badge>
        </div>
      </div>
  );
}
