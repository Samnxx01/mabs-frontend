/** Tonos de una línea del carrito. Movido tal cual desde components/carrito/CartItemColores. */
import type { CartItem, ProductColor } from '@/types/common';

export function resolveCartItemColores(item: Pick<CartItem, 'color' | 'colors'>): ProductColor[] {
  if (Array.isArray(item.colors) && item.colors.length > 0) return item.colors;
  if (item.color) return [item.color];
  return [];
}
