import { invalidarImagenCardGlobal } from '@/app/hooks/useImagenCardGlobal';
import { invalidarImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/**
 * Mantiene al día los tamaños globales de imagen de tarjetas y categorías. Se monta una sola vez para toda
 * la aplicación, así que cada cambio del catálogo genera como mucho una consulta por configuración.
 */
export function useImagenGlobalEnVivo(): void {
  useContenidoPublicoEnVivo('catalogo', () => {
    invalidarImagenCardGlobal();
    invalidarImagenCategoriasGlobal();
  });
}
