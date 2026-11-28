/**
 * @module
 * Cálculos puros de la pantalla Pedidos, movidos tal cual desde el componente.
 */

/** Subtotal del pedido: precio por cantidad de cada ítem (0 si no hay ítems). */
export const subtotalPedido = (items: Array<{ price: number; quantity: number }> | undefined): number =>
    items?.reduce((acc, item) => acc + (item.price * item.quantity), 0) || 0;

/** Pedidos cuyo id o dirección contienen el texto buscado (sin distinguir mayúsculas). */
export const filtrarPedidos = <T extends { id: string; address: string }>(pedidos: T[], busqueda: string): T[] =>
    pedidos.filter(
        (order) => order.id.toLowerCase().includes(busqueda.toLowerCase()) ||
            order.address.toLowerCase().includes(busqueda.toLowerCase())
    );
