import { useCarritoEnVivo } from '@/app/hooks/carrito/useCarritoEnVivo';
import { useCart } from '@/app/providers/CartProvider';

/**
 * Mantiene precios y existencias del mini carrito mientras está abierto. El contenido solo se monta al
 * abrirlo, así que cerrado no genera consultas.
 */
export function useMiniCartEnVivo(): void {
  const { sincronizar, backendCartId } = useCart();
  useCarritoEnVivo(Boolean(backendCartId), sincronizar);
}
