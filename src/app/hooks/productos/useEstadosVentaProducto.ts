import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { consultarEstadosVentaProducto, guardarEstadosVentaProducto, type EstadosVentaProducto, type CambioEstadosVenta } from '@/app/services/admin/productoEstadosVentaService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

/** Estado/orquestacion del editor individual y de todas las imagenes del producto. */
export function useEstadosVentaProducto({ productoId, onActualizado }: { productoId: string; onActualizado: () => Promise<unknown> }) {
  const [datos, setDatos] = useState<EstadosVentaProducto>({ relaciones: [], imagenes: [] });
  const [loading, setLoading] = useState(false), [guardando, setGuardando] = useState(false), [error, setError] = useState('');
  const cargar = useCallback(async () => {
    if (!productoId) return;
    setLoading(true); setError('');
    try { setDatos(await consultarEstadosVentaProducto(productoId)); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudieron cargar los estados.'); }
    finally { setLoading(false); }
  }, [productoId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- cargar es también la recarga tras guardar y por tiempo real y marca loading/error al iniciar; la lectura debe arrancar aquí al cambiar de producto.
  useEffect(() => { void cargar(); }, [cargar]);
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
