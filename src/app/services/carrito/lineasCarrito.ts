/** Búsqueda de líneas y traducción backend → carrito, sacadas de CartProvider (§ Componentes sin lógica). */
import type { CartItem, ProductColor, ProductId } from '@/types/common';
import type { BackendCart, BackendCartItem } from '@/app/services/carritoService';
import { pruneColorQtyCache } from '@/app/services/carrito/cantidadesColor';
import { precioUnitarioFinal } from '@/app/services/carrito/resumenCarrito';
import { getColorCache, getImageCache, pruneColorCache } from '@/app/services/carrito/cacheCarrito';

/** Con id de línea manda ese id; sin él, la primera línea del producto con ese tono. */
export function findCartItem(
  items: CartItem[],
  productId: ProductId,
  colorPantone?: string,
  backendItemId?: string,
): CartItem | undefined {
  if (backendItemId) {
    return items.find((item) => item.backendItemId === backendItemId);
  }
  return items.find(
    (item) => item.id === productId && item.color?.pantone === colorPantone,
  );
}

/** Línea de un tono concreto: primero la que coincide en producto, línea y tono; si no, `findCartItem`. */
export function buscarLineaVariante(items: CartItem[], item: CartItem, pantone: string): CartItem | undefined {
  return items.find(
    (row) => String(row.id) === String(item.id)
      && row.backendItemId === item.backendItemId
      && row.color?.pantone === pantone,
  ) ?? findCartItem(items, item.id, pantone, item.backendItemId);
}

/** Unidades del producto en ese tono (primera línea que coincida). */
export function cantidadEnCarrito(items: CartItem[], productId: ProductId, colorPantone?: string): number {
  const item = items.find(i => i.id === productId && i.color?.pantone === colorPantone);
  return item ? item.quantity : 0;
}

export function estaEnCarrito(items: CartItem[], productId: ProductId, colorPantone?: string): boolean {
  return items.some(i => i.id === productId && i.color?.pantone === colorPantone);
}

function colorFromBackendItem(item: BackendCartItem): ProductColor | undefined {
  const pantone = String(item.colorPantone || '').trim();
  if (!pantone) return undefined;
  return {
    pantone,
    name: String(item.colorNombre || pantone).trim(),
    hex: String(item.colorHex || pantone).trim(),
  };
}

/** Línea del backend convertida en línea del carrito, completada con la imagen y los colores cacheados. */
export function mapBackendItem(item: BackendCartItem): CartItem {
  const images = getImageCache();
  const cacheColors = getColorCache();
  const colorBackend = colorFromBackendItem(item);
  const cacheForProduct = cacheColors[item.productoId] ?? [];
  const coloresItem = colorBackend ? [colorBackend] : cacheForProduct;
  const colorItem = colorBackend ?? (cacheForProduct.length === 1 ? cacheForProduct[0] : undefined);
  return {
    id: item.productoId,
    name: item.nombre,
    description: '',
    price: precioUnitarioFinal(item),
    originalPrice: undefined,
    discountType: item.descuentoItem?.tipo || 'NINGUNO',
    discountValue: Number(item.descuentoItem?.valor || 0),
    grossSubtotal: Number(item.subtotalBruto || 0),
    netSubtotal: Number(item.subtotalNeto || 0),
    baseImponible: Number(item.baseImponible ?? item.subtotalNeto ?? 0),
    totalImpuestos: Number(item.totalImpuestos || 0),
    totalConImpuestos: Number(item.totalConImpuestos ?? item.subtotalNeto ?? 0),
    detalleImpuestos: item.detalleImpuestos ?? [],
    image: images[item.productoId] ?? '',
    category: '',
    color: colorItem,
    colors: coloresItem.length ? coloresItem : undefined,
    stock: item.stockDisponible,
    available: item.stockSuficiente,
    purchaseLimit: item.cantidadMaxima ?? null,
    createdAt: '',
    updatedAt: '',
    quantity: item.cantidad,
    addedAt: new Date().toISOString(),
    backendItemId: item._id || item.iud,
  };
}

/** Líneas del carrito del backend; de paso descarta de las cachés los productos que ya no están. */
export function mapBackendCart(cart: BackendCart): CartItem[] {
  const items = cart.items.map(mapBackendItem);
  const productoIds = items.map((item) => String(item.id));
  pruneColorCache(productoIds);
  pruneColorQtyCache(productoIds);
  return items;
}
