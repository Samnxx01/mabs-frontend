/** Recarga el carrito cuando checkout avisa que el backend lo ajustó (§ Componentes sin lógica). */
import { useEffect } from 'react';
import { CARRITO_AJUSTADO_EVENT } from '@/app/services/carritoService';

/** @param sincronizar Recarga del carrito; sus fallos se ignoran porque el carrito local sigue siendo válido. */
export function useCarritoAjustado(sincronizar: () => Promise<void>): void {
  // El checkout puede ajustar el carrito en el backend (reglas de venta cambiadas): se recarga al avisar.
  // EN: Reload the cart when checkout reports it was auto-adjusted by the backend.
  useEffect(() => {
    const recargar = () => {
      void sincronizar().catch(() => undefined);
    };
    window.addEventListener(CARRITO_AJUSTADO_EVENT, recargar);
    return () => window.removeEventListener(CARRITO_AJUSTADO_EVENT, recargar);
  }, [sincronizar]);
}
