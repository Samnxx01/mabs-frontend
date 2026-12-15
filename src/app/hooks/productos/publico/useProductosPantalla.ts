/** Modelo de pantalla del catálogo: estado, URL y acciones; sin JSX ni acceso HTTP directo. */
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '@/app/providers/CartProvider';
import { getCategoriaId, resolverCategoriaDesdeQuery, type BackendCategoria } from '@/app/services/productosService';
import { categoriasDePrimerNivel, subcategoriasDe, filtrarYOrdenarProductos, elementosDePagina, productoCatalogoParaCarrito } from '@/app/services/catalogoProductosVista';
import { esErrorProductoRequiereColor } from '@/app/utils/productColorUtils';
import type { Product as ComponentProduct } from '@/types/components';
import { useCargaCatalogoPublico } from './useCargaCatalogoPublico';

/** Devuelve el modelo visual y las acciones vigentes, conservando los efectos del flujo original. */
export function useProductosPantalla() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();

  const [categorias, setCategorias] = useState<BackendCategoria[]>([]);
  const [productos, setProductos] = useState<ComponentProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<string>('default');
  const [page, setPage] = useState<number>(1);

  const productsPerPage = 12;
  const categoriaQuery = searchParams.get('categoria');
  const busqueda = searchParams.get('q') || '';

  const categoriaActivaId = useMemo(
    () => resolverCategoriaDesdeQuery(categoriaQuery, categorias),
    [categoriaQuery, categorias]
  );

  const categoriaActiva = useMemo(
    () => categorias.find((c) => getCategoriaId(c) === categoriaActivaId),
    [categorias, categoriaActivaId]
  );

  const categoriasPadre = useMemo(() => categoriasDePrimerNivel(categorias), [categorias]);
  const subcategoriasActivas = useMemo(
    () => subcategoriasDe(categorias, categoriaActiva, categoriaActivaId),
    [categorias, categoriaActiva, categoriaActivaId],
  );

  useCargaCatalogoPublico({ categorias, setCategorias, setProductos, setLoading, categoriaActivaId, setPage });

  const filteredAndSortedProducts = useMemo(
    () => filtrarYOrdenarProductos(productos, busqueda, sortBy),
    [productos, sortBy, busqueda],
  );
  const currentProducts = useMemo(
    () => elementosDePagina(filteredAndSortedProducts, page, productsPerPage),
    [page, filteredAndSortedProducts],
  );

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedProducts.length / productsPerPage));

  const handleCategoryChange = (categoriaId: string | null): void => {
    const params = new URLSearchParams(searchParams);
    if (categoriaId) params.set('categoria', categoriaId);
    else params.delete('categoria');
    setSearchParams(params);
    setPage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const handleAddToCart = async (product: ComponentProduct): Promise<void> => {
    const cartProduct = productoCatalogoParaCarrito(product);
    try {
      await addToCart(cartProduct, 1);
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

  const irAlInicio = (): void => { navigate('/'); };

  return {
    busqueda,
    loading,
    categoriaActiva,
    categoriaActivaId,
    categoriasPadre,
    subcategoriasActivas,
    filteredAndSortedProducts,
    currentProducts,
    productsPerPage,
    totalPages,
    page,
    sortBy,
    handleCategoryChange,
    handleSearchChange,
    handleSortChange,
    handlePageChange,
    handleAddToCart,
    irAlInicio,
  };
}
