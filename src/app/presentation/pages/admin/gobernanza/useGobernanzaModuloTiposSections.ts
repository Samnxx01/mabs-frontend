import { useCallback, useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '../hooks/useAjustarAlCambiar';
import { fetchGobernanzaModuloTiposSections } from './gobernanzaModuloService';
import { mergeSectionsOpciones } from './gobernanzaModuloTipoDefaults';

export function useGobernanzaModuloTiposSections(
  enabled = true,
  sugerida?: string | null
) {
  const [sections, setSections] = useState<string[]>([]);
  // Nace en true si está habilitado: el efecto de abajo siempre pide las sections al montar.
  const [loading, setLoading] = useState(enabled);

  /** Pide las sections; `setLoading(false)` ocurre al terminar (el inicio de la carga se ajusta aparte). */
  const cargar = useCallback((): Promise<string[]> => {
    if (!enabled) return Promise.resolve([]);
    return fetchGobernanzaModuloTiposSections()
      .then((rows) => {
        const merged = mergeSectionsOpciones(rows, sugerida, []);
        setSections(merged);
        return merged;
      })
      .catch(() => {
        const merged = mergeSectionsOpciones([], sugerida, []);
        setSections(merged);
        return merged;
      })
      .finally(() => {
        setLoading(false);
      });
  }, [enabled, sugerida]);

  /** Recarga manual: marca «cargando» y vuelve a pedir; devuelve las sections resultantes. */
  const refresh = useCallback(async () => {
    if (!enabled) return [];
    setLoading(true);
    return cargar();
  }, [enabled, cargar]);

  // Al cambiar `enabled`/`sugerida` (las entradas de `cargar`) se marca «cargando» durante el render.
  useAjustarAlCambiar([enabled, sugerida], () => {
    if (enabled) setLoading(true);
  });

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return { sections, loading, refresh };
}
