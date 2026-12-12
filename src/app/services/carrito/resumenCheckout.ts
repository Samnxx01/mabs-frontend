/**
 * @module
 * Cifras que muestra el checkout a partir del carrito. Funciones puras, sin estado ni red.
 */
import type { CartItem } from '@/types/common';

/** Cifras derivadas del carrito para la revisión del pedido. */
export interface ResumenCheckout {
  totalFinal: number;
  subtotalFinal: number;
  subtotalBruto: number;
  descuentoProductos: number;
  baseGravable: number;
  ivaIncluido: boolean;
  subtotalSinIvaDirecto: boolean;
}

/**
 * Calcula totales, descuentos y base gravable del pedido.
 * @param cartItems Líneas del carrito.
 * @param cartSummary Resumen local del carrito (respaldo cuando el backend no trae total).
 * @param totalBackend Total calculado por el backend; manda cuando es mayor que cero.
 * @param totalDescuentoCodigo Descuento aplicado por código.
 * @returns Cifras del resumen del checkout.
 */
export const calcularResumenCheckout = (
  cartItems: CartItem[],
  cartSummary: { total: number; subtotal: number },
  totalBackend: number,
  totalDescuentoCodigo: number,
): ResumenCheckout => {
  const totalFinal = cartItems.length === 0 ? 0 : totalBackend > 0 ? totalBackend : cartSummary.total;

  const subtotalFinal = cartSummary.subtotal > 0 ? cartSummary.subtotal : totalFinal;

  const subtotalBruto = cartItems.reduce(
    (total, item) => total + Number(item.grossSubtotal ?? item.price * item.quantity),
    0,
  );

  const subtotalNetoProductos = cartItems.reduce(
    (total, item) => total + Number(item.netSubtotal ?? item.price * item.quantity),
    0,
  );

  const descuentoProductos = Math.max(0, subtotalBruto - subtotalNetoProductos);

  // La base de cada ítem ya viene sin el IVA incluido (precio final) y con el descuento por código
  // repartido; sumarlas hace que Base + impuestos cuadre con el total. Sin esos datos, se usa el neto.
  const itemsConBase = cartItems.filter((item) => item.baseImponible !== undefined && item.baseImponible !== null);

  const baseGravable = itemsConBase.length === cartItems.length && cartItems.length > 0
    ? Math.max(0, cartItems.reduce((total, item) => total + Number(item.baseImponible || 0), 0))
    : Math.max(0, subtotalNetoProductos - totalDescuentoCodigo);

  // IVA incluido en el precio: la base es menor que el neto, así que el "subtotal" visible debe ser la base sin IVA.
  const ivaIncluido = baseGravable < subtotalNetoProductos - totalDescuentoCodigo;

  const hayDescuentos = descuentoProductos > 0 || totalDescuentoCodigo > 0;

  const subtotalSinIvaDirecto = ivaIncluido && !hayDescuentos;

  return {
    totalFinal,
    subtotalFinal,
    subtotalBruto,
    descuentoProductos,
    baseGravable,
    ivaIncluido,
    subtotalSinIvaDirecto,
  };
};
