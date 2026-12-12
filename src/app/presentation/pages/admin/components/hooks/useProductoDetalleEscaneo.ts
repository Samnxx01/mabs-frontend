// Consulta del producto escaneado.
import { useEffect, useState } from 'react';
import productosService, { type ProductoConStock } from '@/app/services/productosService';

/** Busca el producto del código de barras escaneado. @param codigoBarras null o vacío = sin consulta. */
export function useProductoDetalleEscaneo(codigoBarras: string | null) {
  const [cargando, setCargando] = useState(false);
  const [producto, setProducto] = useState<ProductoConStock | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!codigoBarras) {
      setProducto(null);
      setError(null);
      return;
    }
    let cancelado = false;
    setCargando(true);
    setError(null);
    setProducto(null);
    productosService.buscarProductoPorCodigoBarras(codigoBarras)
      .then((data) => { if (!cancelado) setProducto(data); })
      .catch((err: Error) => { if (!cancelado) setError(err.message || 'No se encontró el producto'); })
      .finally(() => { if (!cancelado) setCargando(false); });
    return () => { cancelado = true; };
  }, [codigoBarras]);

  const venta = producto?.productoVentaRelacion;
  const stock = producto?.stockDisponible;

  return {
    cargando,
    producto,
    error,
    venta,
    stock,
  };
}
