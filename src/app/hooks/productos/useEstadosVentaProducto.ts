import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { consultarEstadosVentaProducto, guardarEstadosVentaProducto, type EstadosVentaProducto, type CambioEstadosVenta } from '@/app/services/admin/productoEstadosVentaService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

/** Estado/orquestacion del editor individual y de todas las imagenes del producto. */
export function useEstadosVentaProducto({ productoId, onActualizado }: { productoId: string; onActualizado: () => Promise<unknown> }) {
  const [datos, setDatos] = useState<EstadosVentaProducto>({ relaciones: [], imagenes: [] });
  const [loading, setLoading] = useState(() => Boolean(productoId)), [guardando, setGuardando] = useState(false), [error, setError] = useState('');
  // Al cambiar de producto se marca la carga y se limpia el error durante el render (al montar ya nacen así).
  const [productoPrevio, setProductoPrevio] = useState(productoId);
  if (productoPrevio !== productoId) {
    setProductoPrevio(productoId);
    if (productoId) { setLoading(true); setError(''); }
  }
  /** Lee los estados sin marcar la carga: lo hacen `cargar` o el ajuste en render. */
  const leer = useCallback((): Promise<void> => {
    if (!productoId) return Promise.resolve();
    return consultarEstadosVentaProducto(productoId)
      .then((respuesta) => { setDatos(respuesta); })
      .catch((e) => { setError(e instanceof Error ? e.message : 'No se pudieron cargar los estados.'); })
      .finally(() => { setLoading(false); });
  }, [productoId]);
  /** Recarga tras guardar o por tiempo real. */
  const cargar = useCallback(async () => {
    if (!productoId) return;
    setLoading(true); setError('');
    await leer();
  }, [productoId, leer]);
  useEffect(() => { void leer(); }, [leer]);
  const guardar = async (cambio: Omit<CambioEstadosVenta, 'productoIds'>) => {
    if (guardando || !productoId) return;
    setGuardando(true); setError('');
    try {
      await guardarEstadosVentaProducto({ productoIds: [productoId], ...cambio });
      await cargar(); await onActualizado();
      toast.success('Estados guardados.');
    } catch (e) { const mensaje = e instanceof Error ? e.message : 'No se pudo guardar el estado.'; setError(mensaje); toast.error(mensaje); }
    finally { setGuardando(false); }
  };
  useParametrizacionRealtime(['productos', 'imagenes-productos'], async () => {
    await cargar(); await onActualizado();
  }, Boolean(productoId) && !guardando);
  return { datos, loading, guardando, error,
    cambiarRelacion: (estado: boolean) => guardar({ estadoRelacion: estado }),
    cambiarImagen: (id: string, estado: boolean) => guardar({ mediaIds: [id], estadoImagenes: estado }),
    cambiarTodasImagenes: (estado: boolean) => guardar({ estadoImagenes: estado }),
  };
}
