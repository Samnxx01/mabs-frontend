/** Modelo de carrito: coordina contextos, checkout y acciones sin renderizar. */
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/app/providers/CartProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { useCheckoutCarrito } from '@/app/hooks/carrito/useCheckoutCarrito';
import { useManejadoresCarrito } from '@/app/hooks/carrito/useManejadoresCarrito';
import { montosVisiblesCarrito } from '@/app/services/carrito/resumenCarrito';
import { groupCartItemsByProduct } from '@/app/services/carrito/cantidadesColor';
export function useCarritoPantalla() {
  const {
    cartItems,
    removeFromCart,
    updateVariantQuantity,
    addColorVariant,
    getAvailableColors,
    cartSummary,
    descuentoAplicado,
    totalDescuentoCodigo,
    totalImpuestos,
    detalleImpuestos,
    backendCartId,
    ensureBackendCart,
    totalBackend,
    alertas,
    loading,
    aplicarDescuento,
    removerDescuento,
  } = useCart();

  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    billingGuestOpen,
    setBillingGuestOpen,
    datosSugeridos,
    handleProceedToCheckout,
    guardarFacturacionInvitado,
  } = useCheckoutCarrito({ user, backendCartId, ensureBackendCart, navigate });

  const {
    codigoInput, setCodigoInput, applyingCode, removingProductId,
    handleVariantQuantityChange, handleAddColorVariant, handleRemoveGroup, handleAplicarCodigo, handleRemoverCodigo,
  } = useManejadoresCarrito({ removeFromCart, updateVariantQuantity, addColorVariant, aplicarDescuento, removerDescuento });

  const { subtotal, totalFinal, impuestos } = montosVisiblesCarrito(cartSummary, totalBackend, totalImpuestos);

  const cartGroups = groupCartItemsByProduct(cartItems);

  // ── Item component ────────────────────────────────────────────────────────


  return { permitirOtro: Boolean(user), cartItems, getAvailableColors, descuentoAplicado, totalDescuentoCodigo, detalleImpuestos, alertas, loading, navigate, billingGuestOpen, setBillingGuestOpen, datosSugeridos, handleProceedToCheckout, guardarFacturacionInvitado, codigoInput, setCodigoInput, applyingCode, removingProductId, handleVariantQuantityChange, handleAddColorVariant, handleRemoveGroup, handleAplicarCodigo, handleRemoverCodigo, subtotal, totalFinal, impuestos, cartGroups };
}
