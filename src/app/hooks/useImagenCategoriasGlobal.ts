import { useEffect, useState } from 'react';
import productosService from '@/app/services/productosService';
import { conservarIgual } from '@/app/utils/conservarIgual';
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
      // Misma referencia si nada cambió: así las tarjetas no se repintan en cada aviso del catálogo.
      current = conservarIgual(current, normalizeImagenCategorias(data));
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

/**
 * El admin pudo cambiar el tamaño: se vuelve a pedir si hay tarjetas montadas y, si no, la siguiente
 * que se monte lo consulta de nuevo. La suscripción vive en `useImagenGlobalEnVivo`.
 */
export const invalidarImagenCategoriasGlobal = (): void => {
  if (listeners.size) void load();
  else loaded = false;
};

export function useImagenCategoriasGlobal(): ImagenCategoriasGlobal {
  const [cfg, setCfg] = useState<ImagenCategoriasGlobal>(current);

  useEffect(() => {
    listeners.add(setCfg);
    if (!loaded) void load();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Sincroniza con el valor compartido a nivel de módulo, que pudo cambiar entre el render y la suscripción; useSyncExternalStore no está disponible en el React simulado de las pruebas.
    else setCfg(current);
    return () => {
      listeners.delete(setCfg);
    };
  }, []);

  return cfg;
}
