/**
 * Transformaciones puras del catálogo público. Conservan los criterios vigentes;
 * no consultan la API ni mantienen estado de React.
 */
import type { Product as ComponentProduct } from '@/types/components';
import type { Product as CommonProduct } from '@/types/common';
import { getCategoriaId, getCategoriaPadreId, type BackendCategoria } from './productosService';

export const OPCIONES_ORDEN_CATALOGO = [
  { value: 'default', label: 'Relevancia' },
  { value: 'price-asc', label: 'Menor precio' },
  { value: 'price-desc', label: 'Mayor precio' },
  { value: 'name-asc', label: 'A-Z (Nombre)' },
  { value: 'name-desc', label: 'Z-A (Nombre)' },
];

/** Compara nombres y descripciones con la normalización de búsqueda existente. */
const normalizarBusqueda = (texto: string): string => texto
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('es')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

/** Filtra y ordena una copia del listado, sin modificar productos ni precios. */
export function filtrarYOrdenarProductos(productos: ComponentProduct[], busqueda: string, sortBy: string): ComponentProduct[] {
  const palabras = normalizarBusqueda(busqueda).split(/\s+/).filter(Boolean);
  const list = productos.filter((producto) => {
    const texto = normalizarBusqueda(`${producto.name} ${producto.description || ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
  switch (sortBy) {
    case 'price-asc': list.sort((a, b) => a.price - b.price); break;
    case 'price-desc': list.sort((a, b) => b.price - a.price); break;
    case 'name-asc': list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'name-desc': list.sort((a, b) => b.name.localeCompare(a.name)); break;
    default: break;
  }
  return list;
}

/** Categorías que ofrece el selector principal, con el criterio actual de nivel. */
export const categoriasDePrimerNivel = (categorias: BackendCategoria[]): BackendCategoria[] =>
  categorias.filter((categoria) => Number(categoria.nivel) === 1);

/** Conserva la selección de subcategorías hermanas o hijas que presenta la página. */
export function subcategoriasDe(categorias: BackendCategoria[], categoriaActiva: BackendCategoria | undefined, categoriaActivaId: string | undefined): BackendCategoria[] {
  if (!categoriaActivaId) return [];
  const padreId = getCategoriaPadreId(categoriaActiva || {} as BackendCategoria) || categoriaActivaId;
  return categorias.filter((categoria) => getCategoriaPadreId(categoria) === padreId);
}

/** IDs de consulta del padre y sus hijas. Mantiene orden y solicitudes del flujo vigente. */
export function categoriasDeConsulta(categorias: BackendCategoria[], categoriaId: string | undefined): string[] {
  const categoria = categorias.find((item) => getCategoriaId(item) === categoriaId);
  const esPadre = Boolean(categoriaId && categoria && Number(categoria.nivel) === 1);
  return esPadre
    ? [categoriaId!, ...categorias.filter((item) => getCategoriaPadreId(item) === categoriaId).map((item) => getCategoriaId(item))]
    : [];
}

/** Paginación local existente: misma base uno, tamaño y comportamiento de slice. */
export function elementosDePagina<T>(lista: T[], page: number, productsPerPage: number): T[] {
  const startIndex = (page - 1) * productsPerPage;
  return lista.slice(startIndex, startIndex + productsPerPage);
}

/** Payload vigente del carrito; conserva valores y fechas generadas al pulsar agregar. */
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
