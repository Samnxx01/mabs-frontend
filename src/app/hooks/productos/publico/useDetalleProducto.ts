/** Carga, selección y carrito del detalle público; la vista conserva solo renderizado. */
import { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '@/app/providers/CartProvider';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import productosService, { getProductoDescripcionCompleta, mapProducto, type BackendProducto } from '@/app/services/productosService';
import type { Product as CommonProduct } from '@/types/common';
import { PLACEHOLDER, imagenesProducto } from '@/app/services/productoPublicoDetalle';

/** Conserva orden de carga, estado, mensajes y payload del carrito del componente original. */
export function useDetalleProducto() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [producto, setProducto] = useState<BackendProducto | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>(PLACEHOLDER);
  const [selectedColor, setSelectedColor] = useState<{ nombre: string; valor: string } | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdded, setIsAdded] = useState<boolean>(false);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  /** Producto de la URL actual: la recarga en vivo de uno anterior que llegue tarde se descarta. */
  const idActual = useRef(id);
  idActual.current = id;

  useEffect(() => {
    if (!id) return;
    let vigente = true;
    setLoading(true);
    productosService.obtenerProductoPublico(id)
      .then((data) => {
        if (!vigente) return;
        setProducto(data);
        const imagenes = imagenesProducto(data);
        setSelectedImage(imagenes[0] || PLACEHOLDER);
        const colores = data.productoVentaRelacion?.coloresPermitidos || [];
        setSelectedColor(colores[0] ? {
          nombre: String(colores[0].nombre || 'Color 1'),
          valor: String(colores[0].valor || 'transparent'),
        } : null);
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
  const colores = useMemo(() => (
    producto?.productoVentaRelacion?.coloresPermitidos || []
  ).map((color, index) => ({
    nombre: String(color.nombre || `Color ${index + 1}`),
    valor: String(color.valor || 'transparent'),
  })), [producto]);

  const handleAddToCart = async (): Promise<void> => {
    if (!productoCard) return;
    const productToAdd: CommonProduct = {
      id: productoCard.id,
      name: productoCard.name,
      description: productoCard.description || '',
      price: productoCard.price,
      image: selectedImage,
      category: productoCard.category || '',
      stock: 100,
      available: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      color: selectedColor ? {
        name: selectedColor.nombre,
        pantone: selectedColor.valor,
        hex: selectedColor.valor,
      } : undefined,
    };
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

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
    const target = e.target as HTMLImageElement;
    target.onerror = null;
    target.src = PLACEHOLDER;
  };
  return { navigate, producto, selectedImage, setSelectedImage, selectedColor, setSelectedColor, quantity, setQuantity, isAdded, isAdding, loading, productoCard, descripcionCompleta, imagenes, colores, handleAddToCart, handleImageError };
}
