/**
 * Orquestación del carrito (carga, operaciones de ítems, descuentos y sincronización), movida tal cual
 * desde CartProvider (§ Componentes sin lógica). El orden de los hooks es el mismo.
 */
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';

import type { Product, CartItem, ProductId, CartSummary, ProductColor } from '@/types/common';
import {
  clearColorQty,
  isLegacyMultiColorLine,
  resolveLegacyColorQtyMap,
  saveColorQty,
} from '@/app/services/carrito/cantidadesColor';
import { resolveCartItemColores } from '@/app/services/carrito/coloresLinea';
import carritoService, {
  type BackendCart,
  type BackendCartTaxDetail,
  type DescuentoCodigo,
  type CartAlerta,
  getCarritoPublicId,
} from '@/app/services/carritoService';
import { calcularResumenCarrito, totalCantidadesColor } from '@/app/services/carrito/resumenCarrito';
import {
  getColorCache,
  olvidarColoresCarrito,
  saveImageCache,
  saveProductColorsCache,
} from '@/app/services/carrito/cacheCarrito';
import {
  buscarLineaVariante,
  cantidadEnCarrito,
  estaEnCarrito,
  findCartItem,
  mapBackendCart,
} from '@/app/services/carrito/lineasCarrito';
import { useCarritoAjustado } from '@/app/hooks/carrito/useCarritoAjustado';
import { limpiarSesionCarritoObsoleto, clearCheckoutSessionCompleta } from '@/app/utils/checkoutSessionCache';
import { toast } from 'react-toastify';
import productosService from '@/app/services/productosService';
import {
  mapColoresPermitidos,
  MENSAJE_PRODUCTO_REQUIERE_COLOR,
  resolverColorUnicoParaCarrito,
} from '@/app/utils/productColorUtils';

// ── Tipos del contexto ─────────────────────────────────────────────────────

export interface CartContextType {
  // Items y resumen
  cartItems: CartItem[];
  cartSummary: CartSummary;
  // Estado del backend
  backendCartId: string | null;
  descuentoAplicado: (DescuentoCodigo & { codigo: string }) | null;
  totalDescuentoCodigo: number;
  totalImpuestos: number;
  detalleImpuestos: BackendCartTaxDetail[];
  totalBackend: number;
  alertas: CartAlerta[];
  loading: boolean;
  carritoCancelado: boolean;
  // Operaciones
  addToCart: (product: Product, quantity: number) => Promise<void>;
  removeFromCart: (productId: ProductId, colorPantone?: string, backendItemId?: string) => Promise<void>;
  updateQuantity: (
    productId: ProductId,
    colorPantone: string | undefined,
    newQuantity: number,
    backendItemId?: string,
  ) => Promise<void>;
  updateVariantQuantity: (item: CartItem, color: ProductColor, newQuantity: number) => Promise<void>;
  /** Agrega al carrito el mismo producto en OTRO tono (nueva línea; el backend suma cantidad si el tono ya existe). */
  addColorVariant: (item: CartItem, color: ProductColor, quantity?: number) => Promise<void>;
  /** Tonos disponibles cacheados para el producto (ver saveProductColorsCache en addToCart). */
  getAvailableColors: (productId: ProductId) => ProductColor[];
  clearCart: () => Promise<void>;
  aplicarDescuento: (codigo: string) => Promise<void>;
  removerDescuento: () => Promise<void>;
  sincronizar: () => Promise<void>;
  ensureBackendCart: () => Promise<string | null>;
  // Utilidades
  getItemCount: (productId: ProductId, colorPantone?: string) => number;
  isInCart: (productId: ProductId, colorPantone?: string) => boolean;
}

/** Estado y operaciones del carrito contra el backend. Solo debe usarlo CartProvider (una sola instancia). */
export function useEstadoCarrito(): CartContextType {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [backendCartId, setBackendCartId] = useState<string | null>(null);
  const [descuentoAplicado, setDescuentoAplicado] = useState<(DescuentoCodigo & { codigo: string }) | null>(null);
  const [totalDescuentoCodigo, setTotalDescuentoCodigo] = useState(0);
  const [totalImpuestos, setTotalImpuestos] = useState(0);
  const [detalleImpuestos, setDetalleImpuestos] = useState<BackendCartTaxDetail[]>([]);
  const [totalBackend, setTotalBackend] = useState(0);
  const [alertas, setAlertas] = useState<CartAlerta[]>([]);
  const [loading, setLoading] = useState(true);
  const [carritoCancelado, setCarritoCancelado] = useState(false);
  const cantidadItemsAnterior = useRef(0);

  // Aplica el estado del backend al estado local
  const applyBackendCart = useCallback((cart: BackendCart) => {
    const cancelado = cart.estado === 'CANCELADO' && cart.items.length === 0;
    setCarritoCancelado(cancelado);
    if (cancelado && cantidadItemsAnterior.current > 0) {
      clearCheckoutSessionCompleta();
      toast.info('Transacción cancelada', { toastId: 'carrito-transaccion-cancelada' });
    }
    cantidadItemsAnterior.current = cart.items.length;
    const cartId = getCarritoPublicId(cart);
    // Solo enlazar operaciones de ítems a carritos ACTIVO persistidos (sin id = carrito eliminado).
    setBackendCartId(cart.estado === 'ACTIVO' && cartId ? cartId : null);
    setCartItems(mapBackendCart(cart));
    setTotalDescuentoCodigo(cart.totalDescuentoCodigo ?? 0);
    setTotalImpuestos(cart.totalImpuestos ?? 0);
    setDetalleImpuestos(cart.detalleImpuestos ?? []);
    setTotalBackend(cart.total ?? 0);
    setDescuentoAplicado(
      cart.codigoDescuentoAplicado && cart.descuentoCodigo
        ? { ...cart.descuentoCodigo, codigo: cart.codigoDescuentoAplicado }
        : null,
    );
  }, []);

  // Carga el carrito del backend al montar para usuario autenticado o invitado.
  useEffect(() => {
    // `loading` nace en true y este efecto solo se repite si cambia `applyBackendCart` (estable), así que no hace falta reponerlo.
    carritoService.obtenerOCrear()
      .then(applyBackendCart)
      .catch(() => { /* sin conexión: continuar en modo local */ })
      .finally(() => setLoading(false));
  }, [applyBackendCart]);

  // ── Operaciones de ítems ─────────────────────────────────────────────────

  const addToCart = useCallback(async (product: Product, quantity: number): Promise<void> => {
    const productoId = String(product.id);
    // El backend no almacena imagen/color: persistimos en caché local por producto.
    if (product.image) saveImageCache(productoId, product.image);

    let colorToSend = product.color;
    if (!colorToSend) {
      const data = await productosService.obtenerProductoPublico(productoId);
      const relacion = data.productoVentaRelacion;
      const coloresCatalogo = mapColoresPermitidos(
        relacion?.coloresPermitidos || [],
        relacion?.cantidadColoresRender,
      );
      if (coloresCatalogo.length) saveProductColorsCache(productoId, coloresCatalogo);
      colorToSend = resolverColorUnicoParaCarrito(coloresCatalogo) ?? undefined;
      if (!colorToSend && coloresCatalogo.length > 1) {
        throw new Error(MENSAJE_PRODUCTO_REQUIERE_COLOR);
      }
    } else {
      saveProductColorsCache(productoId, [colorToSend]);
    }

    const updated = await carritoService.agregarItem(
      backendCartId || '',
      String(product.id),
      quantity,
      colorToSend ? { color: colorToSend } : undefined,
    );
    applyBackendCart(updated);
  }, [applyBackendCart, backendCartId]);

  const removeFromCart = useCallback(async (
    productId: ProductId,
    colorPantone?: string,
    backendItemId?: string,
  ): Promise<void> => {
    if (!backendCartId) throw new Error('No hay carrito activo');
    const item = findCartItem(cartItems, productId, colorPantone, backendItemId);
    if (!item?.backendItemId) {
      throw new Error('No se encontró el ítem en el carrito. Recarga la página e intenta de nuevo.');
    }
    const updated = await carritoService.eliminarItem(backendCartId, item.backendItemId);
    applyBackendCart(updated);
  }, [backendCartId, cartItems, applyBackendCart]);

  const addColorVariant = useCallback(async (
    item: CartItem,
    color: ProductColor,
    quantity = 1,
  ): Promise<void> => {
    // El backend (agregarItem) ya distingue por productoId+colorPantone: si el
    // tono ya está en el carrito suma cantidad, si es otro tono crea una línea nueva.
    const updated = await carritoService.agregarItem(
      backendCartId || '',
      String(item.id),
      quantity,
      { color },
    );
    applyBackendCart(updated);
  }, [backendCartId, applyBackendCart]);

  const getAvailableColors = useCallback((productId: ProductId): ProductColor[] => {
    return getColorCache()[String(productId)] || [];
  }, []);

  const splitLegacyMultiColorItem = useCallback(async (
    item: CartItem,
    qtyMap: Record<string, number>,
  ): Promise<void> => {
    if (!backendCartId || !item.backendItemId) return;
    const colores = resolveCartItemColores(item);
    if (item.backendItemId) {
      await carritoService.eliminarItem(backendCartId, item.backendItemId);
    }
    for (const color of colores) {
      const qty = Number(qtyMap[color.pantone] || 0);
      if (qty > 0) {
        await carritoService.agregarItem(backendCartId, String(item.id), qty, { color });
      }
    }
    clearColorQty(String(item.id));
    const cart = await carritoService.obtenerOCrear();
    applyBackendCart(cart);
  }, [backendCartId, applyBackendCart]);

  const updateQuantity = useCallback(async (
    productId: ProductId,
    colorPantone: string | undefined,
    newQuantity: number,
    backendItemId?: string,
  ): Promise<void> => {
    if (newQuantity <= 0) {
      await removeFromCart(productId, colorPantone, backendItemId);
      return;
    }

    const item = findCartItem(cartItems, productId, colorPantone, backendItemId);
    if (!backendCartId || !item?.backendItemId) return;
    const updated = await carritoService.actualizarCantidad(backendCartId, item.backendItemId, newQuantity);
    applyBackendCart(updated);
  }, [backendCartId, cartItems, removeFromCart, applyBackendCart]);

  const updateVariantQuantity = useCallback(async (
    item: CartItem,
    color: ProductColor,
    newQuantity: number,
  ): Promise<void> => {
    if (!backendCartId) return;

    if (isLegacyMultiColorLine(item)) {
      const baseMap = resolveLegacyColorQtyMap(item) ?? {};
      const qtyMap = { ...baseMap, [color.pantone]: Math.max(0, newQuantity) };
      const total = totalCantidadesColor(qtyMap);
      if (total <= 0) {
        await removeFromCart(item.id, undefined, item.backendItemId);
        clearColorQty(String(item.id));
        return;
      }
      saveColorQty(String(item.id), color.pantone, Math.max(0, newQuantity));
      await splitLegacyMultiColorItem(item, qtyMap);
      return;
    }

    const pantone = color.pantone;
    const line = buscarLineaVariante(cartItems, item, pantone);

    if (newQuantity <= 0) {
      if (line) await removeFromCart(item.id, pantone, line.backendItemId);
      return;
    }

    if (line?.backendItemId) {
      const updated = await carritoService.actualizarCantidad(backendCartId, line.backendItemId, newQuantity);
      applyBackendCart(updated);
      return;
    }

    await carritoService.agregarItem(backendCartId, String(item.id), newQuantity, { color });
    const cart = await carritoService.obtenerOCrear();
    applyBackendCart(cart);
  }, [
    backendCartId,
    cartItems,
    removeFromCart,
    applyBackendCart,
    splitLegacyMultiColorItem,
  ]);

  const clearCart = useCallback(async (): Promise<void> => {
    if (!backendCartId) {
      setCartItems([]);
      olvidarColoresCarrito();
      return;
    }
    try {
      const cart = await carritoService.obtenerPorIdSeguro(backendCartId);
      if (!cart) {
        limpiarSesionCarritoObsoleto();
        const updated = await carritoService.obtenerOCrear();
        applyBackendCart(updated);
        setCartItems([]);
        olvidarColoresCarrito();
        return;
      }
      const estado = String(cart.estado || '').toUpperCase();
      if (estado !== 'ACTIVO') {
        const updated = await carritoService.obtenerOCrear();
        // Cerrar una compra completada no es cancelar una nueva transacción.
        cantidadItemsAnterior.current = 0;
        applyBackendCart(updated);
        setCartItems([]);
        olvidarColoresCarrito();
        return;
      }
      const updated = await carritoService.vaciar(backendCartId);
      applyBackendCart(updated);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err || '');
      if (/\[404\]/i.test(msg) && /carrito no encontrado/i.test(msg)) {
        limpiarSesionCarritoObsoleto();
      }
      const updated = await carritoService.obtenerOCrear().catch(() => null);
      if (updated) applyBackendCart(updated);
      setCartItems([]);
      olvidarColoresCarrito();
    }
  }, [backendCartId, applyBackendCart]);

  // ── Descuentos ───────────────────────────────────────────────────────────

  const aplicarDescuento = useCallback(async (codigo: string): Promise<void> => {
    if (!backendCartId) throw new Error('No hay carrito activo');
    const updated = await carritoService.aplicarDescuento(backendCartId, codigo);
    applyBackendCart(updated);
  }, [backendCartId, applyBackendCart]);

  const removerDescuento = useCallback(async (): Promise<void> => {
    if (!backendCartId) return;
    const updated = await carritoService.removerDescuento(backendCartId);
    applyBackendCart(updated);
  }, [backendCartId, applyBackendCart]);

  // ── Sincronización ───────────────────────────────────────────────────────

  const sincronizar = useCallback(async (): Promise<void> => {
    if (!backendCartId) return;
    const { carrito, alertas: nuevasAlertas } = await carritoService.sincronizar(backendCartId);
    applyBackendCart(carrito);
    setAlertas(nuevasAlertas);
  }, [backendCartId, applyBackendCart]);

  useCarritoAjustado(sincronizar);

  const ensureBackendCart = useCallback(async (): Promise<string | null> => {
    if (backendCartId) {
      try {
        const synced = await carritoService.sincronizar(backendCartId);
        applyBackendCart(synced.carrito);
        setAlertas(synced.alertas);
        return backendCartId;
      } catch {
        /* Re-resolver por sesión si el id en contexto quedó obsoleto */
      }
    }

    const cart = await carritoService.obtenerOCrear();
    const carritoId = getCarritoPublicId(cart);
    if (!carritoId) {
      applyBackendCart(cart);
      return null;
    }

    const synced = await carritoService.sincronizar(carritoId);
    applyBackendCart(synced.carrito);
    setAlertas(synced.alertas);
    return carritoId;
  }, [applyBackendCart, backendCartId]);

  // ── Resumen local ────────────────────────────────────────────────────────

  const cartSummary = useMemo(
    (): CartSummary => calcularResumenCarrito(cartItems, totalBackend, totalImpuestos),
    [cartItems, totalBackend, totalImpuestos],
  );

  // ── Utilidades ───────────────────────────────────────────────────────────

  const getItemCount = useCallback((productId: ProductId, colorPantone?: string): number => {
    return cantidadEnCarrito(cartItems, productId, colorPantone);
  }, [cartItems]);

  const isInCart = useCallback((productId: ProductId, colorPantone?: string): boolean => {
    return estaEnCarrito(cartItems, productId, colorPantone);
  }, [cartItems]);

  // ── Valor del contexto ───────────────────────────────────────────────────

  const value: CartContextType = {
    cartItems,
    cartSummary,
    backendCartId,
    descuentoAplicado,
    totalDescuentoCodigo,
    totalImpuestos,
    detalleImpuestos,
    totalBackend,
    alertas,
    loading,
    carritoCancelado,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateVariantQuantity,
    addColorVariant,
    getAvailableColors,
    clearCart,
    aplicarDescuento,
    removerDescuento,
    sincronizar,
    ensureBackendCart,
    getItemCount,
    isInCart,
  };

  return value;
}
