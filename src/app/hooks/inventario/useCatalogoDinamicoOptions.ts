import { useEffect, useState } from 'react';

export type CatalogoDinamicoOption = {
  codigo: string;
  nombre: string;
  extra?: string;
};

type ParametrosCatalogoDinamico = {
  value: string;
  onChange: (codigo: string, option?: CatalogoDinamicoOption) => void;
  options: CatalogoDinamicoOption[];
  loading: boolean;
  refreshKey: number;
  loadOptions?: () => Promise<CatalogoDinamicoOption[]>;
};

/**
 * Opciones de un selector de catálogo: las recibidas por props o las que entregue `loadOptions`.
 *
 * - Services: ninguno propio; llama `loadOptions` (la pasa quien usa el selector).
 * - Cuándo: al montar y cuando cambian `refreshKey` o `loadOptions`.
 * - Entrega: `options` y `loading`. Ante error deja la lista vacía y escribe en consola.
 * - Efecto: si no hay `value`, selecciona la primera opción cargada.
 * - Al desmontar: ignora la respuesta que llegue tarde.
 */
export function useCatalogoDinamicoOptions({
  value,
  onChange,
  options: optionsProp,
  loading: loadingProp,
  refreshKey,
  loadOptions,
}: ParametrosCatalogoDinamico): { options: CatalogoDinamicoOption[]; loading: boolean } {
  const [options, setOptions] = useState<CatalogoDinamicoOption[]>(optionsProp);
  const [loading, setLoading] = useState(loadingProp);

  // Sin `loadOptions` la lista sigue a la prop: se ajusta durante el render (no en un efecto) con la misma convergencia.
  if (!loadOptions && options !== optionsProp) setOptions(optionsProp);

  useEffect(() => {
    if (!loadOptions) return;
    let mounted = true;
    const load = async (): Promise<void> => {
      try {
        setLoading(true);
        const data = await loadOptions();
        if (!mounted) return;
        setOptions(data);
        if (!value && data[0]?.codigo) {
          onChange(data[0].codigo, data[0]);
        }
      } catch (error) {
        console.error('Error cargando catálogo dinámico:', error);
        if (mounted) setOptions([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Solo se recarga con refreshKey/loadOptions; value, onChange y options no deben repetir la consulta.
  }, [refreshKey, loadOptions]);

  return { options, loading };
}
