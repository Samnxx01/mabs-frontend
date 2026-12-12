import { useCallback, useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '../hooks/useAjustarAlCambiar';
import { fetchGobernanzaModuloRutasOpciones } from './gobernanzaModuloService';
import type { GobernanzaRutaOpcionApi } from './gobernanzaModuloApiTypes';

export function useGobernanzaModuloRutasOpciones(slug: string | null, enabled = true) {
  const [rutas, setRutas] = useState<GobernanzaRutaOpcionApi[]>([]);
  const [sugerida, setSugerida] = useState<GobernanzaRutaOpcionApi | null>(null);
  const [ayuda, setAyuda] = useState<string | null>(null);
  // Nace en true si está habilitado: el efecto de abajo siempre pide las rutas al montar.
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  /** Pide las rutas; los `setState` ocurren tras el `await` (el indicador de carga se ajusta aparte). */
  const cargar = useCallback((): Promise<void> => {
    if (!enabled) return Promise.resolve();
    return fetchGobernanzaModuloRutasOpciones(slug ?? undefined)
      .then((data) => {
        setRutas(data?.rutas ?? []);
        setSugerida(data?.sugerida ?? null);
        setAyuda(data?.meta?.ayuda ?? null);
      })
      .catch((err: unknown) => {
        setRutas([]);
        setSugerida(null);
        setAyuda(null);
        setError(err instanceof Error ? err.message : 'Error al cargar rutas');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [enabled, slug]);

  /** Recarga manual: marca «cargando», limpia el error y vuelve a pedir. */
  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    await cargar();
  }, [enabled, cargar]);

  // Al cambiar `enabled`/`slug` (las entradas de `cargar`) se reinicia durante el render, sin setState síncrono en el efecto.
  useAjustarAlCambiar([enabled, slug], () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
  });

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return { rutas, sugerida, ayuda, loading, error, refresh };
}
