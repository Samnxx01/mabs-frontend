import { useCallback, useEffect, useState } from 'react';
import productosService, { type ProductoCatalogoLimites } from '@/app/services/productosService';
import { cacheMiniCartConfig, mapLimitesToMiniCartConfig } from '@/app/config/miniCartConfig';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

export const DEFAULT_PRODUCTO_CATALOGO_LIMITES: ProductoCatalogoLimites = {
  nombreMax: 120,
  descripcionMax: 2000,
  descripcionCortaMax: 500,
  miniCartSidePanelThreshold: 2,
  miniCartMaxProductos: 10,
  imagenesMaxPorProducto: 1,
};

export function useProductoCatalogoConfig(options: { autoLoad?: boolean } = {}) {
  const { autoLoad = true } = options;
  const [config, setConfig] = useState<ProductoCatalogoLimites>(DEFAULT_PRODUCTO_CATALOGO_LIMITES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  /** Lee los límites sin marcar `loading`: lo marcan `load` o el ajuste en render. */
  const leer = useCallback((): Promise<ProductoCatalogoLimites> => productosService.obtenerLimitesCatalogo()
    .then((data) => {
      const merged = { ...DEFAULT_PRODUCTO_CATALOGO_LIMITES, ...data };
      setConfig(merged);
      setLoaded(true);
      return merged;
    })
    .catch(() => {
      setConfig(DEFAULT_PRODUCTO_CATALOGO_LIMITES);
      setLoaded(true);
      return DEFAULT_PRODUCTO_CATALOGO_LIMITES;
    })
    .finally(() => { setLoading(false); }), []);

  const load = useCallback(async (): Promise<ProductoCatalogoLimites> => {
    setLoading(true);
    return leer();
  }, [leer]);

  const save = useCallback(async (payload?: Partial<ProductoCatalogoLimites>): Promise<ProductoCatalogoLimites> => {
    setSaving(true);
    try {
      const body = payload ?? config;
      const saved = await productosService.actualizarLimitesCatalogo(body);
      const merged = { ...DEFAULT_PRODUCTO_CATALOGO_LIMITES, ...saved };
      setConfig(merged);
      cacheMiniCartConfig(mapLimitesToMiniCartConfig(merged));
      return merged;
    } finally {
      setSaving(false);
    }
  }, [config]);

  const patch = useCallback((partial: Partial<ProductoCatalogoLimites>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const reset = useCallback(() => {
    setConfig(DEFAULT_PRODUCTO_CATALOGO_LIMITES);
  }, []);

  // La carga automática marca `loading` durante el render; el efecto solo lee.
  useAjustarAlCambiar([autoLoad], () => { if (autoLoad) setLoading(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (autoLoad) void leer();
  }, [autoLoad, leer]);

  return {
    config,
    setConfig,
    patch,
    reset,
    load,
    save,
    loading,
    saving,
    loaded,
  };
}
