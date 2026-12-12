import { useEffect, useState } from 'react';
import productosService from '@/app/services/productosService';
import { conservarIgual } from '@/app/utils/conservarIgual';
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
      // Misma referencia si nada cambió: así las tarjetas no se repintan en cada aviso del catálogo.
      current = conservarIgual(current, normalizeImagenCard(data));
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

/**
 * El admin pudo cambiar el tamaño: se vuelve a pedir si hay tarjetas montadas y, si no, la siguiente
 * que se monte lo consulta de nuevo. La suscripción vive en `useImagenGlobalEnVivo`.
 */
export const invalidarImagenCardGlobal = (): void => {
  if (listeners.size) void load();
  else loaded = false;
};

export function useImagenCardGlobal(): ImagenCardConfig {
  const [cfg, setCfg] = useState<ImagenCardConfig>(current);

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
