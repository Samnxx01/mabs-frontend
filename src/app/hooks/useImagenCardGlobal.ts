import { useEffect, useState } from 'react';
import productosService from '@/app/services/productosService';
import { IMAGEN_CARD_DEFAULT, normalizeImagenCard, type ImagenCardConfig } from '@/app/utils/imagenCard';

/**
 * Tamaño global de imagen de tarjeta. Una sola petición compartida por todas las tarjetas
 * (módulo-level) y se refresca con `refreshImagenCardGlobal()` tras guardar desde el admin.
 */
let current: ImagenCardConfig = IMAGEN_CARD_DEFAULT;
let inflight: Promise<void> | null = null;
let loaded = false;
const listeners = new Set<(cfg: ImagenCardConfig) => void>();

const load = (): Promise<void> => {
  if (inflight) return inflight;
  inflight = productosService
    .obtenerImagenCardPublico()
    .then((data) => {
      current = normalizeImagenCard(data);
    })
    .catch(() => {
      // Sin respuesta: se conservan los defaults para no romper el catálogo.
    })
    .finally(() => {
      loaded = true;
      inflight = null;
      listeners.forEach((fn) => fn(current));
    });
  return inflight;
};

export const refreshImagenCardGlobal = (): Promise<void> => load();

export function useImagenCardGlobal(): ImagenCardConfig {
  const [cfg, setCfg] = useState<ImagenCardConfig>(current);

  useEffect(() => {
    listeners.add(setCfg);
    if (!loaded) void load();
    else setCfg(current);
    return () => {
      listeners.delete(setCfg);
    };
  }, []);

  return cfg;
}
