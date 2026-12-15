/** Adaptación de variantes de carrito: colores legacy y cantidades, sin estado ni JSX. */
import type { CartItem, ProductColor } from '@/types/common';
import { resolveCartItemColores } from '@/app/services/carrito/coloresLinea';
import { resolveLegacyColorQtyMap } from '@/app/services/carrito/cantidadesColor';
export type CartVariantLine = {
  color: ProductColor;
  quantity: number;
  lineKey: string;
};

export function isPlaceholderColor(color: ProductColor | undefined): boolean {
  if (!color) return true;
  return color.pantone === '_default' && color.name === '—';
}

export function resolveCartVariantLines(item: CartItem): CartVariantLine[] {
  const legacyMap = resolveLegacyColorQtyMap(item);
  if (legacyMap) {
    const colores = resolveCartItemColores(item);
    return colores.map((color) => ({
      color,
      quantity: Number(legacyMap[color.pantone] || 0),
      lineKey: `${item.backendItemId || item.id}-${color.pantone}`,
    }));
  }

  const colores = resolveCartItemColores(item);
  const color = colores[0] || item.color;
  if (!color || isPlaceholderColor(color)) {
    return [{
      color: { pantone: '_default', name: '—', hex: '#ccc' },
      quantity: item.quantity,
      lineKey: item.backendItemId || String(item.id),
    }];
  }

  return [{
    color,
    quantity: item.quantity,
    lineKey: item.backendItemId || `${item.id}-${color.pantone}`,
  }];
}

