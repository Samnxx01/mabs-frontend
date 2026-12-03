/**
 * @module
 * Cifras del carrito: resumen local, precio unitario final de cada ítem y montos por línea.
 * Movido tal cual desde CartProvider y Checkout. Funciones puras. Totales por grupo: ver ./totalesCarrito.
 */
import type { CartSummary } from '@/types/common';

type NumeroBackend = number | string | null | undefined;

export interface LineaCarrito {
    price: number;
    quantity: number;
    netSubtotal?: NumeroBackend;
    grossSubtotal?: NumeroBackend;
    baseImponible?: NumeroBackend;
    totalConImpuestos?: NumeroBackend;
}

/** Resumen local del carrito: manda el total del backend; el envío solo suma si el backend no trae total. */
export const calcularResumenCarrito = (
    cartItems: LineaCarrito[],
    totalBackend: number,
    totalImpuestos: number,
): CartSummary => {
    const subtotal = cartItems.reduce(
        (acc, item) => acc + Number(item.netSubtotal ?? item.price * item.quantity),
        0,
    );
    const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
    const tax = totalImpuestos;
    const shipping = subtotal > 100000 ? 0 : 15000;
    const totalLineas = cartItems.reduce(
        (acc, item) => acc + Number(item.totalConImpuestos ?? item.price * item.quantity),
        0,
    );
    const total = totalBackend > 0 ? totalBackend : totalLineas + shipping;
    return { totalItems, subtotal, tax, shipping, total };
};

/** Precio unitario que muestra el carrito: el guardado; si no, total con impuestos / cantidad; si no, el de lista. */
export const precioUnitarioFinal = (item: {
    cantidad?: NumeroBackend;
    precioFinalUnitario?: NumeroBackend;
    totalConImpuestos?: NumeroBackend;
    precioUnitario: number;
}): number => {
    const cantidad = Math.max(1, Number(item.cantidad || 1));
    const precioFinalGuardado = Number(item.precioFinalUnitario || 0);
    const precioFinalPersistido = Number(
        precioFinalGuardado > 0
            ? precioFinalGuardado
            : item.totalConImpuestos != null
                ? Number(item.totalConImpuestos) / cantidad
                : item.precioUnitario,
    );
    return Number.isFinite(precioFinalPersistido) ? precioFinalPersistido : item.precioUnitario;
};

/** Suma de las cantidades repartidas por color. */
export const totalCantidadesColor = (qtyMap: Record<string, unknown>): number =>
    Object.values(qtyMap).reduce<number>((acc, n) => acc + Number(n || 0), 0);

/** Total que se muestra en una línea: con impuestos, si no el neto, si no precio por cantidad. */
export const totalLineaCarrito = (item: LineaCarrito): number =>
    Number(item.totalConImpuestos ?? item.netSubtotal ?? item.price * item.quantity);

/** Base gravable que se muestra en una línea. */
export const baseLineaCarrito = (item: LineaCarrito): number =>
    Number(item.baseImponible ?? item.netSubtotal ?? 0);

/** La línea tiene descuento de producto cuando el bruto supera al neto. */
export const lineaTieneDescuento = (item: LineaCarrito): boolean =>
    Number(item.grossSubtotal || 0) > Number(item.netSubtotal || 0);

/** Monto del descuento de la línea (usar solo si `lineaTieneDescuento`). */
export const descuentoLineaCarrito = (item: LineaCarrito): number =>
    Number(item.grossSubtotal) - Number(item.netSubtotal);

/**
 * Total e impuestos que pinta la página del carrito: si el backend trae total (> 0) mandan sus cifras;
 * si no, las del resumen local.
 */
export const montosVisiblesCarrito = (
    resumen: CartSummary,
    totalBackend: number,
    totalImpuestos: number,
): { subtotal: number; totalFinal: number; impuestos: number } => ({
    subtotal: resumen.subtotal,
    totalFinal: totalBackend > 0 ? totalBackend : resumen.total,
    impuestos: totalBackend > 0 ? totalImpuestos : resumen.tax,
});

/** Cantidad máxima de una línea: el menor entre disponible y límite por compra; si falta uno manda el otro. */
export const maximoCantidadLinea = (line: { stock?: number | null; purchaseLimit?: number | null }): number | null =>
    line.stock != null && line.purchaseLimit != null
        ? Math.min(line.stock, line.purchaseLimit)
        : line.purchaseLimit ?? line.stock ?? null;

/** true si alguna línea no está disponible (stock insuficiente): avisa en el grupo y bloquea el pago. */
export const hayLineaSinDisponibilidad = (lines: Array<{ available?: unknown }>): boolean =>
    lines.some((line) => !line.available);

/** Primera alerta de sincronización cuyo SKU coincide con alguna línea del grupo. */
export const alertaDeLineas = <A extends { sku?: unknown }>(alertas: A[], lines: object[]): A | undefined =>
    alertas.find((a) => lines.some((line) => a.sku === (line as { sku?: string }).sku));
