import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/**
 * Vuelve a sincronizar el carrito cuando cambia el catálogo (precio, impuestos o existencias) o un código
 * de descuento. La sincronización no muestra indicador de carga ni toca el código que se esté escribiendo.
 * @param activo Solo se sincroniza mientras sea verdadero (hay carrito con líneas y aún se puede cambiar).
 * @param sincronizar Recarga del carrito; sus fallos se ignoran porque el carrito local sigue siendo válido.
 */
export function useCarritoEnVivo(activo: boolean, sincronizar: () => Promise<void>): void {
  const recargar = (): void => {
    if (activo) void sincronizar().catch(() => undefined);
  };
  useContenidoPublicoEnVivo('catalogo', recargar);
  // Por el canal público llega también a los carritos anónimos.
  useContenidoPublicoEnVivo('codigos-descuento', recargar);
}
