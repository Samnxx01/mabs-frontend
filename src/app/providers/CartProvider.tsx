import { createContext, useContext, ReactNode } from 'react';
import { useEstadoCarrito, type CartContextType } from '@/app/hooks/carrito/useEstadoCarrito';

const CartContext = createContext<CartContextType | null>(null);

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}

// ── Provider ───────────────────────────────────────────────────────────────

interface CartProviderProps { children: ReactNode }

export default function CartProvider({ children }: CartProviderProps) {
  const value = useEstadoCarrito();
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
