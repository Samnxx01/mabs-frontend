/** @module Pedidos de ejemplo de la pantalla Pedidos (todavía sin API). */

export interface OrderItem {
    name: string;
    price: number;
    quantity: number;
    properties: string;
}

export interface Order {
    id: string;
    quantity: number;
    date: string;
    address: string;
    total: number;
    status: string;
    items: OrderItem[];
    shipping?: number;
    discount?: number;
    note?: string;
    paymentMethod?: string;
}

export const PEDIDOS_EJEMPLO: Order[] = [
    {
        id: '#10ba538b', quantity: 3, date: '10 de nov de 2022', address: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', total: 350.00, status: 'Pendiente',
        items: [
            { name: 'Budi 2011', price: 226.00, quantity: 4, properties: 'Negro, L' },
            { name: 'Resla 2015', price: 101.00, quantity: 4, properties: 'Negro, L' },
            { name: 'Xursche 2018', price: 241.00, quantity: 4, properties: 'Negro, L' }
        ], shipping: 10, discount: 0, note: 'Please deliver ASAP!', paymentMethod: 'Pagado con tarjeta de crédito/débito'
    },
    { id: '#1f110985b', quantity: 3, date: '10 de nov de 2022', address: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', total: 500.00, status: 'Procesado', items: [] },
    { id: '#6d54d506', quantity: 3, date: '22 de dic de 2020', address: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', total: 700.00, status: 'Entregado', items: [] },
    { id: '#753deee0', quantity: 3, date: '14 de dic de 2020', address: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', total: 300.00, status: 'Cancelado', items: [] },
    { id: '#63d35462', quantity: 3, date: '20 de nov de 2020', address: 'Kelly Williams 777 Brockton Avenue, Abington MA 2351', total: 700.00, status: 'Entregado', items: [] }
];
