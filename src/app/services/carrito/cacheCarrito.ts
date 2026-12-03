/**
 * Caché local del carrito, sacada de CartProvider (§ Componentes sin lógica).
 * El backend no almacena la URL de imagen en el carrito: se guarda un mapa { productoId → imageUrl } en
 * localStorage para poder mostrar imágenes después de recargar; lo mismo con los colores del catálogo.
 */
import type { ProductColor } from '@/types/common';

const IMAGES_KEY = 'cart_images';
const COLORS_KEY = 'cart_colors';

export function saveImageCache(productoId: string, imageUrl: string): void {
  try {
    const raw = localStorage.getItem(IMAGES_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[productoId] = imageUrl;
    localStorage.setItem(IMAGES_KEY, JSON.stringify(map));
  } catch { /* ignorar errores de localStorage */ }
}

export function saveProductColorsCache(productoId: string, colores: ProductColor[]): void {
  try {
    if (!colores.length) return;
    const map = getColorCache();
    map[productoId] = colores;
    localStorage.setItem(COLORS_KEY, JSON.stringify(map));
  } catch { /* ignorar errores de localStorage */ }
}

export function getImageCache(): Record<string, string> {
  try {
    const raw = localStorage.getItem(IMAGES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

/** Colores por producto; admite el formato antiguo de un solo color por producto. */
export function getColorCache(): Record<string, ProductColor[]> {
  try {
    const raw = localStorage.getItem(COLORS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ProductColor | ProductColor[]>;
    const map: Record<string, ProductColor[]> = {};
    for (const [productoId, value] of Object.entries(parsed)) {
      if (Array.isArray(value)) map[productoId] = value.filter(Boolean);
      else if (value && typeof value === 'object') map[productoId] = [value];
    }
    return map;
  } catch { return {}; }
}

/** Deja en la caché de colores solo los productos que siguen en el carrito. */
export function pruneColorCache(activeProductoIds: string[]): void {
  try {
    const map = getColorCache();
    const pruned: Record<string, ProductColor[]> = {};
    for (const id of activeProductoIds) {
      if (map[id]?.length) pruned[id] = map[id];
    }
    localStorage.setItem(COLORS_KEY, JSON.stringify(pruned));
  } catch { /* ignorar errores de localStorage */ }
}

/** Borra la caché de colores al vaciar el carrito. Igual que antes, un fallo del storage se propaga. */
export function olvidarColoresCarrito(): void {
  localStorage.removeItem(COLORS_KEY);
}
