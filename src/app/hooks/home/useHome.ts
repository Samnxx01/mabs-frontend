import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from "@/app/providers/CartProvider";
import { type Product as ComponentProduct } from "@/types/components";
import { type Product as CommonProduct } from "@/types/common";
import productosService, { type BackendCategoria, getCategoriaId } from "@/app/services/productosService";
import { esErrorProductoRequiereColor } from '@/app/utils/productColorUtils';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { PRODUCTS_PER_PAGE } from "@/app/config/homeCatalogo.ts";

/**
 * Estado, efectos y acciones de Home. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useHome() {
  const navigate = useNavigate();

  const { addToCart } = useCart();


  const [categorias, setCategorias] = useState<BackendCategoria[]>([]);

  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>('todas');

  const categoriaSeleccionadaRef = useRef(categoriaSeleccionada);

  categoriaSeleccionadaRef.current = categoriaSeleccionada;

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
      .catch(() => {/* falla silenciosa */});
  }, []);


  useEffect(() => { cargarCategorias(); }, [cargarCategorias]);


  /** Última categoría pedida y orden de las consultas: descarta respuestas de otra categoría o ya superadas. */
  const categoriaPedida = useRef<string | undefined>(undefined);
  const emitidas = useRef(0);
  const aplicada = useRef(0);

  // Carga de productos por categoría. En modo silencioso (cambios en vivo del admin) no muestra el
  // esqueleto, no vuelve a la primera página, no avisa de errores y conserva lo que ya se ve si falla.
  const cargarProductos = useCallback(async (categoriaId?: string, silencioso = false) => {
    const propio = ++emitidas.current;
    categoriaPedida.current = categoriaId;
    const vigente = (): boolean => categoriaPedida.current === categoriaId && propio > aplicada.current;
    if (!silencioso) {
      setLoadingProductos(true);
      setPage(0);
    }
    try {
      const data = await productosService.listarParaHome(categoriaId);
      if (!vigente()) return;
      aplicada.current = propio;
      setProductos(data);
    } catch {
      if (!silencioso && vigente()) {
        toast.error('Error cargando productos');
        setProductos([]);
      }
    } finally {
      // El indicador lo apaga la carga visible de la categoría que sigue elegida.
      if (!silencioso && categoriaPedida.current === categoriaId) setLoadingProductos(false);
    }
  }, []);


  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);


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


  // Si la categoría elegida deja de existir (el admin la desactivó), se vuelve a "Todas".
  useEffect(() => {
    if (categoriaSeleccionada === 'todas' || categorias.length === 0) return;
    const sigueVisible = categorias.some((cat, index) =>
      Number(cat.nivel) === 1 && getCategoriaId(cat, index) === categoriaSeleccionada);
    if (!sigueVisible) handleSelectCategoria('todas');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categorias]);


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
