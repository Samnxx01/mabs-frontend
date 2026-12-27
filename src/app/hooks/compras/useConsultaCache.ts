/**
 * Hook base de lectura con caché por clave (§12.1/§12.2): une el store con un `fetcher` de un service.
 *
 * - Sirve el dato cacheado al instante (stale-while-revalidate) y reconsulta solo si la clave está obsoleta
 *   (invalidada por socket) o venció el TTL.
 * - Al cambiar la clave (p. ej. filtros con debounce) el store cancela la petición anterior si nadie más la espera.
 * - `cargando` es solo la primera carga (skeleton); `refrescando` es una reconsulta con datos ya visibles.
 * EN: Cached read hook over the purchasing store.
 */
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { comprasCacheStore, type EntradaCache } from '@/app/stores/comprasCacheStore';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';

/** Opciones del hook. */
export interface OpcionesConsulta {
  /** `false` pospone la carga (carga diferida: pestañas no visibles). */
  habilitado?: boolean;
  /** Vida del dato en ms (por defecto 60 s). */
  ttlMs?: number;
}

/** Estado devuelto a la pantalla. */
export interface EstadoConsulta<T> {
  data: T | undefined;
  error: ErrorCompras | null;
  cargando: boolean;
  refrescando: boolean;
  /** Fuerza la reconsulta (botón "Reintentar"). */
  recargar: () => Promise<void>;
}

/**
 * @param clave Clave de caché (`''` = sin consulta).
 * @param fetcher Función del service; recibe `AbortSignal`.
 * @param opciones Habilitación y TTL.
 */
export function useConsultaCache<T>(clave: string, fetcher: (signal: AbortSignal) => Promise<T>, opciones: OpcionesConsulta = {}): EstadoConsulta<T> {
  const { habilitado = true, ttlMs } = opciones;
  const activo = habilitado && Boolean(clave);
  const entrada: EntradaCache<T> = useSyncExternalStore(comprasCacheStore.suscribir, () => comprasCacheStore.leer<T>(clave));
  const fetcherRef = useRef(fetcher);
  // Última versión del fetcher, guardada en un efecto declarado antes que el resto.
  useEffect(() => { fetcherRef.current = fetcher; });

  // Retiene la clave mientras esta pantalla la usa: al soltarla, si sigue en vuelo y nadie más la espera, se cancela.
  useEffect(() => {
    if (!activo) return undefined;
    comprasCacheStore.retener(clave);
    return () => comprasCacheStore.liberar(clave);
  }, [clave, activo]);

  // Dispara la carga cuando la clave cambia, queda obsoleta o recibe una invalidación nueva (el contador cubre el caso
  // de invalidar una entrada que ya estaba obsoleta); `cargar` ya reutiliza caché vigente y single-flight.
  // EN: Reloads on key change, staleness or any new invalidation.
  useEffect(() => {
    if (!activo) return;
    comprasCacheStore.cargar(clave, (s) => fetcherRef.current(s), { ttlMs }).catch(() => undefined);
  }, [clave, activo, entrada.obsoleta, entrada.invalidaciones, ttlMs]);

  const recargar = useCallback(async (): Promise<void> => {
    if (!activo) return;
    await comprasCacheStore.cargar(clave, (s) => fetcherRef.current(s), { ttlMs, forzar: true }).then(() => undefined, () => undefined);
  }, [clave, activo, ttlMs]);

  const error = entrada.error ? traducirErrorCompras(entrada.error) : null;
  return {
    data: entrada.data,
    error: error && !error.cancelado ? error : null,
    cargando: activo && entrada.data === undefined && !entrada.error,
    refrescando: entrada.cargando && entrada.data !== undefined,
    recargar,
  };
}
