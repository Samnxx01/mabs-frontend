import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '../../../../providers/CartProvider';
import { type Product as ComponentProduct } from '../../../../../types/components';
import { type Product as CommonProduct } from '../../../../../types/common';
import productosService, { type BackendCategoria, getCategoriaId } from '../../../../services/productosService';
import { esErrorProductoRequiereColor } from '@/app/utils/productColorUtils';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { PRODUCTS_PER_PAGE } from './homeTipos';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de Home. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useHome() {
  const navigate = useNavigate();

  const { addToCart } = useCart();


  const [categorias, setCategorias] = useState<BackendCategoria[]>([]);

  const [loadingCategorias, setLoadingCategorias] = useState(true);

  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>('todas');

  const categoriaSeleccionadaRef = useRef(categoriaSeleccionada);

  useEffect(() => { categoriaSeleccionadaRef.current = categoriaSeleccionada; }); // refleja la última versión sin escribir el ref durante el render

  const [productos, setProductos] = useState<ComponentProduct[]>([]);

  const [loadingProductos, setLoadingProductos] = useState(true);

  const [page, setPage] = useState(0);

  // Categorías padre activas, sin depender de que tengan productos destacados.
  const categoriasPadre = categorias.filter((categoria) => Number(categoria.nivel) === 1);


  const maxPage = Math.max(0, Math.ceil(productos.length / PRODUCTS_PER_PAGE) - 1);

  const visibleProductos = productos.slice(page * PRODUCTS_PER_PAGE, (page + 1) * PRODUCTS_PER_PAGE);


  // Carga de categorías activas
  const cargarCategorias = useCallback(() => {
    productosService.listarCategorias()
      .then((data) => {
        setCategorias(data.filter(c => c.estado !== false));
      })
      .catch(() => {/* falla silenciosa */})
      .finally(() => setLoadingCategorias(false));
  }, []);


  useEffect(() => { cargarCategorias(); }, [cargarCategorias]);


  // Carga de productos por categoría. En modo silencioso (cambios en vivo del admin) no muestra el
  // esqueleto, no vuelve a la primera página, no avisa de errores y conserva lo que ya se ve si falla.
  // La consulta usa promesas (los setState quedan dentro de callbacks); quien llama enciende el esqueleto y vuelve a la página 0.
  const consultarProductos = useCallback((categoriaId?: string, silencioso = false): Promise<void> => productosService
    .listarParaHome(categoriaId)
    .then(setProductos)
    .catch(() => {
      if (!silencioso) {
        toast.error('Error cargando productos');
        setProductos([]);
      }
    })
    .finally(() => {
      if (!silencioso) setLoadingProductos(false);
    }), []);

  const cargarProductos = useCallback(async (categoriaId?: string, silencioso = false) => {
    if (!silencioso) {
      setLoadingProductos(true);
      setPage(0);
    }
    await consultarProductos(categoriaId, silencioso);
  }, [consultarProductos]);


  // Al montar `loadingProductos` ya nace en true y `page` en 0: solo se pide la lista.
  useEffect(() => {
    void consultarProductos();
  }, [consultarProductos]);


  // El admin cambió productos o categorías: se actualiza todo en silencio, sin recargar la página.
  useContenidoPublicoEnVivo('catalogo', () => {
    cargarCategorias();
    const actual = categoriaSeleccionadaRef.current;
    void cargarProductos(actual === 'todas' ? undefined : actual, true);
  });


  const handleSelectCategoria = (id: string) => {
    setCategoriaSeleccionada(id);
    if (id === 'todas') {
      cargarProductos();
      return;
    }
    cargarProductos(id);
  };


  // Si la categoría elegida deja de existir (el admin la desactivó), se vuelve a "Todas" durante el render
  // y el efecto pide de nuevo los productos.
  const [reinicios, setReinicios] = useState(0);
  useAjustarAlCambiar([categorias], () => {
    if (categoriaSeleccionada === 'todas' || categorias.length === 0) return;
    const sigueVisible = categorias.some((cat, index) =>
      Number(cat.nivel) === 1 && getCategoriaId(cat, index) === categoriaSeleccionada);
    if (sigueVisible) return;
    setCategoriaSeleccionada('todas');
    setLoadingProductos(true);
    setPage(0);
    setReinicios((n) => n + 1);
  });
  useEffect(() => {
    if (reinicios) void consultarProductos();
  }, [reinicios, consultarProductos]);


  const handleAddToCart = async (product: ComponentProduct): Promise<void> => {
    const cartProduct: CommonProduct = {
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
    };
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

  return {
    navigate,
    categoriasPadre,
    loadingCategorias,
    maxPage,
    visibleProductos,
    handleSelectCategoria,
    handleAddToCart,
    categoriaSeleccionada,
    productos,
    loadingProductos,
    setPage,
  };
}
