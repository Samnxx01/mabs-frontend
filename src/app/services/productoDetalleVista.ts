/**
 * Utilidades puras de la ficha de producto: imágenes, categoría, colores y el payload que va al carrito.
 */
import type { BackendProducto, mapProducto } from '@/app/services/productosService';
import type { Product } from '@/types/common';

/** Imagen que se muestra cuando el producto no tiene ninguna o la carga falla. */
export const IMAGEN_PRODUCTO_PLACEHOLDER = 'https://placehold.co/500x500/f3f4f6/a3a3a3?text=IMG';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/** Color seleccionable de un producto. */
export interface ColorProducto {
  nombre: string;
  valor: string;
}

/**
 * Completa las rutas de medios servidas por la API con el origen del backend.
 * @param url Ruta o URL del medio.
 * @returns URL utilizable por el navegador.
 */
export const urlMedioProducto = (url: string): string => {
  const value = String(url || '').trim();
  if (!value || value.startsWith('http') || value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (!value.startsWith('/api') || !API_BASE_URL.startsWith('http')) return value;
  // Una base terminada en / tambien debe producir /api, sin duplicar separadores.
  return `${API_BASE_URL.replace(/\/+$/, '').replace(/\/api$/, '')}${value}`;
};

/** Nombre de la categoría a mostrar; si no hay, el tipo de producto. */
export const categoriaLabel = (producto?: BackendProducto | null): string => {
  const categoria = producto?.productoVentaRelacion?.categoria ?? producto?.categoria;
  if (typeof categoria === 'object' && categoria !== null) return String(categoria.nombre || '');
  if (typeof categoria === 'string') return categoria;
  return producto?.productoVentaRelacion?.tipo || producto?.tipo || 'PRODUCTO';
};

/** Imágenes del producto sin duplicados: primero las de la relación de venta y luego las del producto. */
export const imagenesProducto = (producto: BackendProducto): string[] => {
  const relacion = producto.productoVentaRelacion;
  const mediaImagenes = relacion?.media?.filter((item) => item.tipo === 'image').map((item) => item.url) || [];
  const imagenesRelacion = Array.isArray(relacion?.imagenes) ? relacion.imagenes : [];
  const imagenesBase = Array.isArray(producto.imagenes) ? producto.imagenes : [];
  return Array.from(new Set([...mediaImagenes, ...imagenesRelacion, ...imagenesBase]
    .filter(Boolean)
    .map(urlMedioProducto)));
};

/** Colores permitidos normalizados, con nombre y valor por defecto. */
export const coloresProducto = (producto?: BackendProducto | null): ColorProducto[] =>
  (producto?.productoVentaRelacion?.coloresPermitidos || []).map((color, index) => ({
    nombre: String(color.nombre || `Color ${index + 1}`),
    valor: String(color.valor || 'transparent'),
  }));

/**
 * Arma el producto que recibe el carrito.
 * @param ficha Producto ya normalizado para la vista.
 * @param imagen Imagen elegida.
 * @param color Color elegido, si el producto tiene colores.
 * @returns Payload con la forma que espera el carrito.
 */
export const productoParaCarrito = (
  ficha: ReturnType<typeof mapProducto>,
  imagen: string,
  color: ColorProducto | null,
): Product => ({
  id: ficha.id,
  name: ficha.name,
  description: ficha.description || '',
  price: ficha.price,
  image: imagen,
  category: ficha.category || '',
  stock: 100,
  available: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  color: color ? {
    name: color.nombre,
    pantone: color.valor,
    hex: color.valor,
  } : undefined,
});
