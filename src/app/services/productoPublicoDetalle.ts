/** Resolución visual del detalle público; mantiene URLs, categorías e imágenes originales. */
import type { BackendProducto } from '@/app/services/productosService';
export const PLACEHOLDER = 'https://placehold.co/500x500/f3f4f6/a3a3a3?text=IMG';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export const mediaSrc = (url: string): string => {
  const value = String(url || '').trim();
  if (!value || value.startsWith('http') || value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (!value.startsWith('/api') || !API_BASE_URL.startsWith('http')) return value;
  return `${API_BASE_URL.replace(/\/api\/?$/, '')}${value}`;
};

export const categoriaLabel = (producto?: BackendProducto | null): string => {
  const categoria = producto?.productoVentaRelacion?.categoria ?? producto?.categoria;
  if (typeof categoria === 'object' && categoria !== null) return String(categoria.nombre || '');
  if (typeof categoria === 'string') return categoria;
  return producto?.productoVentaRelacion?.tipo || producto?.tipo || 'PRODUCTO';
};

export const imagenesProducto = (producto: BackendProducto): string[] => {
  const relacion = producto.productoVentaRelacion;
  const mediaImagenes = relacion?.media?.filter((item) => item.tipo === 'image').map((item) => item.url) || [];
  const imagenesRelacion = Array.isArray(relacion?.imagenes) ? relacion.imagenes : [];
  const imagenesBase = Array.isArray(producto.imagenes) ? producto.imagenes : [];
  return Array.from(new Set([...mediaImagenes, ...imagenesRelacion, ...imagenesBase]
    .filter(Boolean)
    .map(mediaSrc)));
};
