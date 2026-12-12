import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { type CartItem, type ProductId } from '@/types/common';
import { useCarritoEnVivo } from '@/app/hooks/carrito/useCarritoEnVivo';

interface Parametros {
  activeStep: number;
  backendCartId: string | null;
  hayItems: boolean;
  sincronizar: () => Promise<void>;
  updateQuantity: (
    productId: ProductId,
    colorPantone: string | undefined,
    newQuantity: number,
    backendItemId?: string,
  ) => Promise<void>;
}

/**
 * Paso de revisión del pedido: cambio de cantidades y sincronización con el carrito real.
 * @param parametros Paso actual, carrito y operaciones del proveedor del carrito.
 * @returns La línea que se está actualizando y la acción para cambiar su cantidad.
 */
export function useRevisionPedidoCheckout({ activeStep, backendCartId, hayItems, sincronizar, updateQuantity }: Parametros) {
  /** Línea del carrito con cambio de cantidad en curso (evita doble clic y desincronización). */
  const [lineaActualizando, setLineaActualizando] = useState<string | null>(null);

  const cambiarCantidadLinea = useCallback(
    async (item: CartItem, nuevaCantidad: number): Promise<void> => {
      if (lineaActualizando || nuevaCantidad === item.quantity) return;
      if (nuevaCantidad < 1) return;
      const key = String(item.backendItemId || item.id);
      setLineaActualizando(key);
      try {
        await updateQuantity(item.id, item.color?.pantone, nuevaCantidad, item.backendItemId);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'No se pudo actualizar la cantidad');
        // Re-alinear la pantalla con el estado real del carrito en el backend.
        try { await sincronizar(); } catch { /* sin conexión */ }
      } finally {
        setLineaActualizando(null);
      }
    },
    [lineaActualizando, sincronizar, updateQuantity],
  );

  /**
   * Mantiene la revisión sincronizada con el carrito real: cambios hechos desde el
   * ícono del carrito (navbar) u otra pestaña se reflejan al volver el foco.
   */
  useEffect(() => {
    if (activeStep !== 0) return undefined;
    const resync = (): void => {
      if (document.visibilityState === 'hidden' || !backendCartId) return;
      void sincronizar().catch(() => { /* sin conexión */ });
    };
    window.addEventListener('focus', resync);
    document.addEventListener('visibilitychange', resync);
    return () => {
      window.removeEventListener('focus', resync);
      document.removeEventListener('visibilitychange', resync);
    };
  }, [activeStep, backendCartId, sincronizar]);

  // Cambios de catálogo o de descuentos mientras se revisa el pedido (nunca con el pago ya preparado).
  useCarritoEnVivo(activeStep === 0 && hayItems, sincronizar);

  return { lineaActualizando, cambiarCantidadLinea };
}
