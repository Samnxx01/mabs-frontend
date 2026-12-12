/**
 * Utilidades puras del catálogo público de productos: búsqueda, orden, árbol de categorías,
 * paginación y el payload que va al carrito. Sin peticiones ni estado.
 */
import { type BackendCategoria, getCategoriaPadreId } from '@/app/services/productosService';
import type { Product as ComponentProduct } from '@/types/components';
import type { Product as CommonProduct } from '@/types/common';

/** Criterios de orden ofrecidos en el catálogo. */
export const OPCIONES_ORDEN_CATALOGO: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'default', label: 'Relevancia' },
  { value: 'price-asc', label: 'Menor precio' },
  { value: 'price-desc', label: 'Mayor precio' },
  { value: 'name-asc', label: 'A-Z (Nombre)' },
  { value: 'name-desc', label: 'Z-A (Nombre)' },
];

/** Quita tildes, signos y mayúsculas para comparar texto de búsqueda. */
export const normalizarBusqueda = (texto: string): string => texto
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLocaleLowerCase('es')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

/**
 * Filtra por todas las palabras de la búsqueda (nombre y descripción) y ordena una copia del listado.
 * @param productos Productos de la categoría visible.
 * @param busqueda Texto escrito por el cliente.
 * @param orden Valor de `OPCIONES_ORDEN_CATALOGO`.
 * @returns Listado filtrado y ordenado.
 */
export function filtrarYOrdenarProductos(
  productos: ComponentProduct[],
  busqueda: string,
  orden: string,
): ComponentProduct[] {
  const palabras = normalizarBusqueda(busqueda).split(/\s+/).filter(Boolean);
  const list = productos.filter((producto) => {
    const texto = normalizarBusqueda(`${producto.name} ${producto.description || ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
  switch (orden) {
    case 'price-asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'name-asc':
      list.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'name-desc':
      list.sort((a, b) => b.name.localeCompare(a.name));
      break;
    default:
      break;
  }
  return list;
}

/** Categorías de primer nivel. */
export const categoriasDePrimerNivel = (categorias: BackendCategoria[]): BackendCategoria[] =>
  categorias.filter((categoria) => Number(categoria.nivel) === 1);

/**
 * Subcategorías hermanas de la categoría activa (o sus hijas, si la activa es de primer nivel).
 * @param categorias Árbol plano de categorías.
 * @param activa Categoría activa, si ya está cargada.
 * @param activaId Id de la categoría activa.
 */
export function subcategoriasDe(
  categorias: BackendCategoria[],
  activa: BackendCategoria | undefined,
  activaId: string | undefined,
): BackendCategoria[] {
  if (!activaId) return [];
  const padreId = getCategoriaPadreId(activa || {} as BackendCategoria) || activaId;
  return categorias.filter((categoria) => getCategoriaPadreId(categoria) === padreId);
}

/** Total de páginas, con un mínimo de una. */
export const totalPaginas = (total: number, porPagina: number): number =>
  Math.max(1, Math.ceil(total / porPagina));

/** Elementos de la página indicada (base 1). */
export function elementosDePagina<T>(lista: T[], pagina: number, porPagina: number): T[] {
  const inicio = (pagina - 1) * porPagina;
  return lista.slice(inicio, inicio + porPagina);
}

/** Arma el producto que recibe el carrito desde una tarjeta del catálogo. */
export const productoCatalogoParaCarrito = (product: ComponentProduct): CommonProduct => ({
  id: product.id,
  name: product.name,
  description: product.description || '',
  price: product.price,
  image: product.image,
  category: product.category || '',
  stock: 100,
  available: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});
