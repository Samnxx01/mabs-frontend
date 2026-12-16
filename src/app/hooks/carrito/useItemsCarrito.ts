import { useCallback, useMemo } from 'react';
import type { Product, CartItem, ProductId, ProductColor } from '@/types/common';
import carritoService, { type BackendCart } from '@/app/services/carritoService';
import { clearColorQty, isLegacyMultiColorLine, resolveLegacyColorQtyMap, saveColorQty } from '@/app/services/carrito/cantidadesColor';
import { resolveCartItemColores } from '@/app/services/carrito/coloresLinea';
import { totalCantidadesColor } from '@/app/services/carrito/resumenCarrito';
import { getColorCache, saveImageCache, saveProductColorsCache } from '@/app/services/carrito/cacheCarrito';
import { buscarLineaVariante, findCartItem } from '@/app/services/carrito/lineasCarrito';
import productosService from '@/app/services/productosService';
import { mapColoresPermitidos, MENSAJE_PRODUCTO_REQUIERE_COLOR, resolverColorUnicoParaCarrito } from '@/app/utils/productColorUtils';

import type { EjecutarOperacionCarrito } from '@/app/services/carrito/colaCarrito';
type ContextoItems = {
  leerEstado: () => { backendCartId: string | null; cartItems: CartItem[] };
  applyBackendCart: (cart: BackendCart) => void;
  ejecutar: EjecutarOperacionCarrito;
};

/** Operaciones de productos y tonos; no coordina cupones, carga inicial ni el checkout. */
export function useItemsCarrito({ leerEstado, applyBackendCart, ejecutar }: ContextoItems) {
  const addToCart = useCallback(async (product: Product, quantity: number): Promise<void> => {
    const { backendCartId } = leerEstado();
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
  }, [applyBackendCart, leerEstado]);

  const removeFromCart = useCallback(async (
    productId: ProductId,
    colorPantone?: string,
    backendItemId?: string,
  ): Promise<void> => {
    const { backendCartId, cartItems } = leerEstado();
    if (!backendCartId) throw new Error('No hay carrito activo');
    const item = findCartItem(cartItems, productId, colorPantone, backendItemId);
    if (!item?.backendItemId) {
      throw new Error('No se encontró el ítem en el carrito. Recarga la página e intenta de nuevo.');
    }
    const updated = await carritoService.eliminarItem(backendCartId, item.backendItemId);
    applyBackendCart(updated);
  }, [leerEstado, applyBackendCart]);

  const addColorVariant = useCallback(async (
    item: CartItem,
    color: ProductColor,
    quantity = 1,
  ): Promise<void> => {
    const { backendCartId } = leerEstado();
    // El backend (agregarItem) ya distingue por productoId+colorPantone: si el
    // tono ya está en el carrito suma cantidad, si es otro tono crea una línea nueva.
    const updated = await carritoService.agregarItem(
      backendCartId || '',
      String(item.id),
      quantity,
      { color },
    );
    applyBackendCart(updated);
  }, [leerEstado, applyBackendCart]);

  const getAvailableColors = useCallback((productId: ProductId): ProductColor[] => {
    return getColorCache()[String(productId)] || [];
  }, []);

  const splitLegacyMultiColorItem = useCallback(async (
    item: CartItem,
    qtyMap: Record<string, number>,
  ): Promise<void> => {
    const { backendCartId } = leerEstado();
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
  }, [leerEstado, applyBackendCart]);

  const updateQuantity = useCallback(async (
    productId: ProductId,
    colorPantone: string | undefined,
    newQuantity: number,
    backendItemId?: string,
  ): Promise<void> => {
    const { backendCartId, cartItems } = leerEstado();
    if (newQuantity <= 0) {
      await removeFromCart(productId, colorPantone, backendItemId);
      return;
    }

    const item = findCartItem(cartItems, productId, colorPantone, backendItemId);
    if (!backendCartId || !item?.backendItemId) return;
    const updated = await carritoService.actualizarCantidad(backendCartId, item.backendItemId, newQuantity);
    applyBackendCart(updated);
  }, [leerEstado, removeFromCart, applyBackendCart]);

  const updateVariantQuantity = useCallback(async (
    item: CartItem,
    color: ProductColor,
    newQuantity: number,
  ): Promise<void> => {
    const { backendCartId, cartItems } = leerEstado();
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

    const cart = await carritoService.agregarItem(backendCartId, String(item.id), newQuantity, { color });
    applyBackendCart(cart);
  }, [
    leerEstado,
    removeFromCart,
    applyBackendCart,
    splitLegacyMultiColorItem,
  ]);

  return useMemo(() => ({
    addToCart: (...args: Parameters<typeof addToCart>) => ejecutar(() => addToCart(...args)),
    removeFromCart: (...args: Parameters<typeof removeFromCart>) => ejecutar(() => removeFromCart(...args)),
    addColorVariant: (...args: Parameters<typeof addColorVariant>) => ejecutar(() => addColorVariant(...args)),
    updateQuantity: (...args: Parameters<typeof updateQuantity>) => ejecutar(() => updateQuantity(...args)),
    updateVariantQuantity: (...args: Parameters<typeof updateVariantQuantity>) => ejecutar(() => updateVariantQuantity(...args)),
    getAvailableColors,
  }), [ejecutar, addToCart, removeFromCart, addColorVariant, updateQuantity, updateVariantQuantity, getAvailableColors]);
}
