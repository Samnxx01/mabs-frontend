import { useState } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/**
 * Contador que avanza cada vez que el admin modifica el `recurso` público indicado. Se pone en las dependencias
 * del efecto que carga ese contenido para volver a pedirlo en silencio, sin duplicar la lógica de carga.
 * @param recurso Nombre del contenido que publica el backend (p. ej. `logos-corporativos`).
 * @returns Versión actual del contenido (empieza en 0).
 */
export const useVersionContenidoPublico = (recurso: string): number => {
  const [version, setVersion] = useState(0);
  useContenidoPublicoEnVivo(recurso, () => setVersion((v) => v + 1));
  return version;
};
