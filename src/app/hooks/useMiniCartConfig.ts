import { useCallback, useEffect, useState } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { conservarIgual } from '@/app/utils/conservarIgual';
import {
  fetchMiniCartConfig,
  getBootstrapMiniCartConfig,
  type MiniCartConfig,
} from '@/app/config/miniCartConfig';

export function useMiniCartConfig() {
  const [config, setConfig] = useState<MiniCartConfig>(() => getBootstrapMiniCartConfig());
  const [loading, setLoading] = useState(true);

  /** Lee la configuración sin marcar `loading` (al montar ya nace en true). */
  const leer = useCallback((): Promise<MiniCartConfig> => fetchMiniCartConfig()
    .then((next) => {
      setConfig(next);
      return next;
    })
    .catch(() => {
      const fallback = getBootstrapMiniCartConfig();
      setConfig(fallback);
      return fallback;
    })
    .finally(() => { setLoading(false); }), []);

  const reload = useCallback(async (): Promise<MiniCartConfig> => {
    setLoading(true);
    return leer();
  }, [leer]);

  useEffect(() => {
    void leer();
  }, [leer]);

  // Límites cambiados por el admin: se releen sin indicador de carga y se conservan los actuales si falla.
  useContenidoPublicoEnVivo('catalogo', () => {
    void fetchMiniCartConfig()
      .then((next) => setConfig((previo) => conservarIgual(previo, next)))
      .catch(() => undefined);
  });

  return { config, loading, reload };
}
