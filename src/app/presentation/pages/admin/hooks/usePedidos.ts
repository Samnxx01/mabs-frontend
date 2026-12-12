import { useState } from 'react';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { filtrarPedidos, subtotalPedido } from '@/app/services/pedidos/pedidosCalculo';
import { PEDIDOS_EJEMPLO, type Order } from '@/app/services/pedidos/pedidosEjemplo';

/** Estado y acciones de la pantalla de órdenes: búsqueda, detalle, cambio de estado y eliminación. */
export function usePedidos() {
    const [search, setSearch] = useState<string>('');
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [openDialog, setOpenDialog] = useState<boolean>(false);
    const [currentOrders, setCurrentOrders] = useState<Order[]>(PEDIDOS_EJEMPLO);

    const handleViewOrder = (order: Order): void => {
        setSelectedOrder(order);
        setOpenDialog(true);
    };

    const handleStatusChange = (orderId: string, newStatus: string): void => {
        setCurrentOrders(prevOrders =>
            prevOrders.map(order =>
                order.id === orderId ? { ...order, status: newStatus } : order
            )
        );
        setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : null);
        toast.success(`Estado del pedido ${orderId} actualizado a: ${newStatus}`);
    };

    const handleDeleteOrder = (order: Order): void => {
        Swal({
            title: '¿Eliminar pedido?',
            text: `Estás a punto de eliminar el pedido ${order.id}. ¿Confirmas la acción?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                setCurrentOrders(prev => prev.filter(o => o.id !== order.id));
                toast.success(`Pedido ${order.id} eliminado.`);
            }
        });
    };

    return {
        search,
        setSearch,
        selectedOrder,
        subtotal: subtotalPedido(selectedOrder?.items),
        openDialog,
        setOpenDialog,
        filteredOrders: filtrarPedidos(currentOrders, search),
        handleViewOrder,
        handleStatusChange,
        handleDeleteOrder,
    };
}
