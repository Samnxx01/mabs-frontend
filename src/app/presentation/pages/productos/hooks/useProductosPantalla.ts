import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '@/app/providers/CartProvider';
import { getCategoriaId } from '@/app/services/productosService';
import { esErrorProductoRequiereColor } from '@/app/utils/productColorUtils';
import {
  categoriasDePrimerNivel,
  elementosDePagina,
  filtrarYOrdenarProductos,
  productoCatalogoParaCarrito,
  subcategoriasDe,
  totalPaginas,
} from '@/app/services/catalogoProductosVista';
import type { Product as ComponentProduct } from '@/types/components';
import { useCatalogoProductos } from './useCatalogoProductos';

/** Productos que se muestran por página. */
const PRODUCTOS_POR_PAGINA = 12;

/**
 * Estado de la pantalla de catálogo: filtros en la URL, orden, paginación y alta en el carrito.
 * @returns Datos listos para pintar y las acciones del cliente.
 */
export function useProductosPantalla() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();

  const [sortBy, setSortBy] = useState<string>('default');
  const [page, setPage] = useState<number>(1);

  const categoriaQuery = searchParams.get('categoria');
  const busqueda = searchParams.get('q') || '';

  const { categorias, categoriaActivaId, productos, loading } = useCatalogoProductos(categoriaQuery, () => setPage(1));

  const categoriaActiva = useMemo(
    () => categorias.find((c) => getCategoriaId(c) === categoriaActivaId),
    [categorias, categoriaActivaId],
  );

  const categoriasPadre = useMemo(() => categoriasDePrimerNivel(categorias), [categorias]);

  const subcategoriasActivas = useMemo(
    () => subcategoriasDe(categorias, categoriaActiva, categoriaActivaId),
    [categorias, categoriaActiva, categoriaActivaId],
  );

  const filteredAndSortedProducts = useMemo(
    () => filtrarYOrdenarProductos(productos, busqueda, sortBy),
    [productos, sortBy, busqueda],
  );

  const totalPages = totalPaginas(filteredAndSortedProducts.length, PRODUCTOS_POR_PAGINA);
  // Una recarga en vivo puede dejar menos páginas: se muestra la última disponible.
  const paginaVisible = Math.min(page, totalPages);

  const currentProducts = useMemo(
    () => elementosDePagina(filteredAndSortedProducts, paginaVisible, PRODUCTOS_POR_PAGINA),
    [paginaVisible, filteredAndSortedProducts],
  );

  /** Cambia la categoría en la URL y vuelve a la primera página. */
  const handleCategoryChange = (categoriaId: string | null): void => {
    const params = new URLSearchParams(searchParams);
    if (categoriaId) params.set('categoria', categoriaId);
    else params.delete('categoria');
    setSearchParams(params);
    setPage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Actualiza la búsqueda sin añadir entradas al historial. */
  const handleSearchChange = (value: string): void => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set('q', value);
    else params.delete('q');
    setSearchParams(params, { replace: true });
    setPage(1);
  };

  const handleSortChange = (value: string): void => {
    setSortBy(value);
    setPage(1);
  };

  const handlePageChange = (newPage: number): void => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Agrega una unidad; si el producto exige color se abre su ficha. */
  const handleAddToCart = async (product: ComponentProduct): Promise<void> => {
    try {
      await addToCart(productoCatalogoParaCarrito(product), 1);
      toast.success(`${product.name} agregado al carrito`, { autoClose: 1500 });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error agregando al carrito';
      if (esErrorProductoRequiereColor(message)) {
        toast.info(message, { autoClose: 3000 });
        navigate(`/producto/${product.id}`);
        return;
      }
      toast.error(message);
    }
  };

  /** Va a la portada. */
  const irAlInicio = (): void => {
    navigate('/');
  };

  return {
    busqueda,
    loading,
    categoriaActiva,
    categoriaActivaId,
    categoriasPadre,
    subcategoriasActivas,
    filteredAndSortedProducts,
    currentProducts,
    productsPerPage: PRODUCTOS_POR_PAGINA,
    totalPages,
    paginaVisible,
    sortBy,
    handleCategoryChange,
    handleSearchChange,
    handleSortChange,
    handlePageChange,
    handleAddToCart,
    irAlInicio,
  };
}
