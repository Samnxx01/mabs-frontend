import { useCallback, useEffect, useState } from 'react';
import reglasVentasService, { type TipoReglaVentaCatalogo } from '@/app/services/reglasVentasService';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

export function useTiposReglaVenta({
  admin = false,
  refreshKey = 0,
  enabled = true,
}: { admin?: boolean; refreshKey?: number; enabled?: boolean } = {}) {
  const [tipos, setTipos] = useState<TipoReglaVentaCatalogo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Lee sin marcar la carga ni limpiar el error: eso lo hacen `recargar` o el ajuste en render. */
  const leer = useCallback((): Promise<TipoReglaVentaCatalogo[]> => {
    if (!enabled) return Promise.resolve([]);
    const consulta = admin
      ? reglasVentasService.listarTiposAdmin()
      : reglasVentasService.listarTiposActivos();
    return consulta
      .then((data) => {
        setTipos(data);
        return data;
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'Error cargando tipos';
        setError(msg);
        setTipos([]);
        return [] as TipoReglaVentaCatalogo[];
      })
      .finally(() => { setLoading(false); });
  }, [admin, enabled]);

  /** Recarga a petición: marca la carga, limpia el error y vuelve a leer. */
  const recargar = useCallback(async (): Promise<TipoReglaVentaCatalogo[]> => {
    if (!enabled) return [];
    setLoading(true);
    setError(null);
    return leer();
  }, [enabled, leer]);

  // Al montar o al cambiar las entradas se marca la carga durante el render; el efecto solo lee.
  useAjustarAlCambiar([admin, enabled, refreshKey], () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
  }, { incluirMontaje: true });
  useEffect(() => {
    void leer();
  }, [leer, refreshKey]);

  const labelPorCodigo = useCallback(
    (codigo: string) => tipos.find((t) => t.codigo === codigo)?.nombre ?? codigo,
    [tipos],
  );

  const comportamientoPorCodigo = useCallback(
    (codigo: string) => tipos.find((t) => t.codigo === codigo)?.comportamiento ?? null,
    [tipos],
  );

  useParametrizacionRealtime(['reglas-ventas', 'tipos-regla-venta'], recargar, enabled);
  return { tipos, loading, error, recargar, labelPorCodigo, comportamientoPorCodigo };
}
