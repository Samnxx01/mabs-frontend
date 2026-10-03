import { useEffect, useState } from 'react';
import productosService from '@/app/services/productosService';
import {
  IMAGEN_CATEGORIAS_DEFAULT,
  normalizeImagenCategorias,
  type ImagenCategoriasGlobal,
} from '@/app/utils/imagenCategoria';

/**
 * Tamaño global de imagen de categorías y subcategorías. Una sola petición compartida por todas
 * las tarjetas (módulo-level); se refresca con `refreshImagenCategoriasGlobal()` tras guardar en el admin.
 */
let current: ImagenCategoriasGlobal = IMAGEN_CATEGORIAS_DEFAULT;
let inflight: Promise<void> | null = null;
let loaded = false;
const listeners = new Set<(cfg: ImagenCategoriasGlobal) => void>();

const load = (): Promise<void> => {
  if (inflight) return inflight;
  inflight = productosService
    .obtenerImagenCategoriasPublico()
    .then((data) => {
      current = normalizeImagenCategorias(data);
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

export const refreshImagenCategoriasGlobal = (): Promise<void> => load();

export function useImagenCategoriasGlobal(): ImagenCategoriasGlobal {
  const [cfg, setCfg] = useState<ImagenCategoriasGlobal>(current);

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
