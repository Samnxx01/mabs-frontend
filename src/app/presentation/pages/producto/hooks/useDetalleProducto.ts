import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import productosService, {
  getProductoDescripcionCompleta,
  mapProducto,
  type BackendProducto,
} from '@/app/services/productosService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useCart } from '@/app/providers/CartProvider';
import {
  IMAGEN_PRODUCTO_PLACEHOLDER,
  coloresProducto,
  imagenesProducto,
  productoParaCarrito,
  type ColorProducto,
} from '@/app/services/productoDetalleVista';

/**
 * Carga la ficha del producto de la URL, mantiene la selección del cliente y la agrega al carrito.
 * @returns Producto, datos derivados, selección (imagen, color, cantidad) y acciones.
 */
export function useDetalleProducto() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [producto, setProducto] = useState<BackendProducto | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>(IMAGEN_PRODUCTO_PLACEHOLDER);
  const [selectedColor, setSelectedColor] = useState<ColorProducto | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdded, setIsAdded] = useState<boolean>(false);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  // Al cambiar de producto se marca la carga en el mismo render (en el montaje `loading` ya nace en true).
  useAjustarAlCambiar([id], () => { if (id) setLoading(true); });

  // Último id pedido: la recarga en vivo descarta la respuesta si mientras tanto se cambió de producto.
  const idActual = useRef(id);
  useEffect(() => { idActual.current = id; }, [id]);

  useEffect(() => {
    if (!id) return;
    // Si cambia de producto antes de responder, la respuesta (o el error) del anterior se descarta.
    let vigente = true;
    productosService.obtenerProductoPublico(id)
      .then((data) => {
        if (!vigente) return;
        setProducto(data);
        setSelectedImage(imagenesProducto(data)[0] || IMAGEN_PRODUCTO_PLACEHOLDER);
        setSelectedColor(coloresProducto(data)[0] ?? null);
      })
      .catch(() => {
        if (!vigente) return;
        toast.error('No se pudo cargar el producto.');
        navigate('/productos', { replace: true });
      })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [id, navigate]);

  // Cambio de catálogo (precio, stock, datos): se refresca el producto sin tocar la cantidad, el color ni la imagen elegidos.
  useContenidoPublicoEnVivo('catalogo', () => {
    if (!id) return;
    void productosService.obtenerProductoPublico(id)
      .then((data) => { if (idActual.current === id) setProducto(data); })
      .catch(() => undefined);
  });

  const productoCard = useMemo(() => (producto ? mapProducto(producto) : null), [producto]);
  const descripcionCompleta = useMemo(
    () => (producto ? getProductoDescripcionCompleta(producto) : ''),
    [producto],
  );
  const imagenes = useMemo(() => (producto ? imagenesProducto(producto) : []), [producto]);
  const colores = useMemo(() => coloresProducto(producto), [producto]);

  /** Agrega el producto al carrito con la imagen, el color y la cantidad elegidos. */
  const handleAddToCart = async (): Promise<void> => {
    if (!productoCard) return;
    const productToAdd = productoParaCarrito(productoCard, selectedImage, selectedColor);
    setIsAdding(true);
    try {
      await addToCart(productToAdd, quantity);
      setIsAdded(true);
      toast.success(`${productoCard.name} agregado al carrito`, { autoClose: 1500 });
      setTimeout(() => setIsAdded(false), 2000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo agregar el producto al carrito.');
    } finally {
      setIsAdding(false);
    }
  };

  /** Regresa a la pantalla anterior. */
  const volver = (): void => {
    navigate(-1);
  };

  return {
    producto,
    productoCard,
    loading,
    descripcionCompleta,
    imagenes,
    colores,
    selectedImage,
    setSelectedImage,
    selectedColor,
    setSelectedColor,
    quantity,
    setQuantity,
    isAdded,
    isAdding,
    handleAddToCart,
    volver,
  };
}
