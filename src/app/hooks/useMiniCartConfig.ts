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

  const reload = useCallback(async (): Promise<MiniCartConfig> => {
    setLoading(true);
    try {
      const next = await fetchMiniCartConfig();
      setConfig(next);
      return next;
    } catch {
      const fallback = getBootstrapMiniCartConfig();
      setConfig(fallback);
      return fallback;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload también es la recarga pública y marca loading al iniciar; al montar loading ya nace en true y la lectura debe arrancar aquí.
    void reload();
  }, [reload]);

  // Límites cambiados por el admin: se releen sin indicador de carga y se conservan los actuales si falla.
  useContenidoPublicoEnVivo('catalogo', () => {
    void fetchMiniCartConfig()
      .then((next) => setConfig((previo) => conservarIgual(previo, next)))
      .catch(() => undefined);
  });

  return { config, loading, reload };
}
