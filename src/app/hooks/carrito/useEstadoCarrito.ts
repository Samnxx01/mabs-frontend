import { useItemsCarrito } from './useItemsCarrito';
import { useCarritoRealtime } from '@/app/realtime/useCarritoRealtime';
import { crearColaCarrito } from '@/app/services/carrito/colaCarrito';
/**
 * Coordina el estado confirmado, la carga y sincronizacion del carrito.
 * Las operaciones de productos y tonos pertenecen a useItemsCarrito; el provider solo publica el contexto.
 */
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';

import type { Product, CartItem, ProductId, CartSummary, ProductColor } from '@/types/common';
import carritoService, {
  type BackendCart,
  type BackendCartTaxDetail,
  type DescuentoCodigo,
  type CartAlerta,
  getCarritoPublicId,
} from '@/app/services/carritoService';
import { calcularResumenCarrito } from '@/app/services/carrito/resumenCarrito';
import {
  olvidarColoresCarrito,
} from '@/app/services/carrito/cacheCarrito';
import {
  cantidadEnCarrito,
  estaEnCarrito,
  mapBackendCart,
} from '@/app/services/carrito/lineasCarrito';
import { useCarritoAjustado } from '@/app/hooks/carrito/useCarritoAjustado';
import { limpiarSesionCarritoObsoleto, clearCheckoutSessionCompleta } from '@/app/utils/checkoutSessionCache';
import { toast } from 'react-toastify';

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
  const revisionCarrito = useRef(0);
  const estadoActual = useRef<{ backendCartId: string | null; cartItems: CartItem[] }>({ backendCartId: null, cartItems: [] });
  const cargaInicial = useRef<Promise<unknown>>(Promise.resolve());
  const cola = useRef(crearColaCarrito(() => cargaInicial.current));
  const ejecutar = cola.current;
  const leerEstado = useCallback(() => estadoActual.current, []);

  // Aplica el estado del backend al estado local
  const applyBackendCart = useCallback((cart: BackendCart) => {
    revisionCarrito.current += 1;
    const cancelado = cart.estado === 'CANCELADO' && cart.items.length === 0;
    setCarritoCancelado(cancelado);
    if (cancelado && cantidadItemsAnterior.current > 0) {
      clearCheckoutSessionCompleta();
      toast.info('Transacción cancelada', { toastId: 'carrito-transaccion-cancelada' });
    }
    cantidadItemsAnterior.current = cart.items.length;
    const cartId = getCarritoPublicId(cart);
    const mappedItems = mapBackendCart(cart);
    estadoActual.current = { backendCartId: cart.estado === 'ACTIVO' && cartId ? cartId : null, cartItems: mappedItems };
    // Solo enlazar operaciones de ítems a carritos ACTIVO persistidos (sin id = carrito eliminado).
    setBackendCartId(cart.estado === 'ACTIVO' && cartId ? cartId : null);
    setCartItems(mappedItems);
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
    let vigente = true;
    const revisionInicial = revisionCarrito.current;
    setLoading(true);
    cargaInicial.current = carritoService.obtenerOCrear()
      .then(cart => {
        if (vigente && revisionCarrito.current === revisionInicial) applyBackendCart(cart);
      })
      .catch(() => { /* sin conexión: continuar en modo local */ })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [applyBackendCart]);

  // ── Operaciones de ítems ─────────────────────────────────────────────────

  const { addToCart, removeFromCart, addColorVariant, getAvailableColors, updateQuantity, updateVariantQuantity } = useItemsCarrito({ leerEstado, applyBackendCart, ejecutar });

  const vaciarItemsLocales = useCallback(() => {
    revisionCarrito.current += 1;
    estadoActual.current = { ...estadoActual.current, cartItems: [] };
    setCartItems([]);
  }, []);

  const clearCart = useCallback(async (): Promise<void> => {
    const { backendCartId } = leerEstado();
    if (!backendCartId) {
      vaciarItemsLocales();
      olvidarColoresCarrito();
      return;
    }
    try {
      const cart = await carritoService.obtenerPorIdSeguro(backendCartId);
      if (!cart) {
        limpiarSesionCarritoObsoleto();
        const updated = await carritoService.obtenerOCrear();
        applyBackendCart(updated);
        vaciarItemsLocales();
        olvidarColoresCarrito();
        return;
      }
      const estado = String(cart.estado || '').toUpperCase();
      if (estado !== 'ACTIVO') {
        const updated = await carritoService.obtenerOCrear();
        // Cerrar una compra completada no es cancelar una nueva transacción.
        cantidadItemsAnterior.current = 0;
        applyBackendCart(updated);
        vaciarItemsLocales();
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
      vaciarItemsLocales();
      olvidarColoresCarrito();
    }
  }, [leerEstado, applyBackendCart, vaciarItemsLocales]);

  // ── Descuentos ───────────────────────────────────────────────────────────

  const aplicarDescuento = useCallback(async (codigo: string): Promise<void> => {
    const { backendCartId } = leerEstado();
    if (!backendCartId) throw new Error('No hay carrito activo');
    const updated = await carritoService.aplicarDescuento(backendCartId, codigo);
    applyBackendCart(updated);
  }, [leerEstado, applyBackendCart]);

  const removerDescuento = useCallback(async (): Promise<void> => {
    const { backendCartId } = leerEstado();
    if (!backendCartId) return;
    const updated = await carritoService.removerDescuento(backendCartId);
    applyBackendCart(updated);
  }, [leerEstado, applyBackendCart]);

  // ── Sincronización ───────────────────────────────────────────────────────

  const sincronizar = useCallback(async (): Promise<void> => {
    const { backendCartId } = leerEstado();
    if (!backendCartId) return;
    const { carrito, alertas: nuevasAlertas } = await carritoService.sincronizar(backendCartId);
    applyBackendCart(carrito);
    setAlertas(nuevasAlertas);
  }, [leerEstado, applyBackendCart]);

  const sincronizarEnCola = useCallback(() => ejecutar(sincronizar), [ejecutar, sincronizar]);
  useCarritoAjustado(sincronizarEnCola);

  useCarritoRealtime(() => ejecutar(async () => {
    const { backendCartId } = leerEstado();
    if (!backendCartId) return;
    const revisionInicial = revisionCarrito.current;
    // Resolver por la sesion actual, igual que al cargar; nunca confiar en un id de otra sesion.
    const cart = await carritoService.obtenerOCrear();
    if (revisionCarrito.current === revisionInicial) applyBackendCart(cart);
  }));

  const ensureBackendCart = useCallback(async (): Promise<string | null> => {
    const { backendCartId } = leerEstado();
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
  }, [applyBackendCart, leerEstado]);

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
    clearCart: () => ejecutar(clearCart),
    aplicarDescuento: codigo => ejecutar(() => aplicarDescuento(codigo)),
    removerDescuento: () => ejecutar(removerDescuento),
    sincronizar: sincronizarEnCola,
    ensureBackendCart: () => ejecutar(ensureBackendCart),
    getItemCount,
    isInCart,
  };

  return value;
}
