/**
 * Peticiones del comprador: carrito, ítems, descuentos, checkout, pago Wompi, comprobantes y pedidos propios.
 * Es la única parte que conoce el identificador de sesión del carrito (cabecera x-session-id).
 */

import { CART_ATTRIBUTION_SESSION_KEY, CART_SESSION_KEY, isGuestSessionIdMisusedAsCarritoId, resolveAttributionGuestSessionId, syncCartSessionWithAttribution } from '@/app/utils/cartSessionAttribution';
import { apiFetch, axiosClient } from '../api';
import { getAuthToken } from '@/app/services/sesionService';
import type { BackendCart, BackendCartItem, CartAlerta, CheckoutResult, PedidoSeguimiento } from './carritoTipos';
import type { MetodoPagoPadre } from '../metodoPagoService';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

const getCartSessionId = (): string => {
  syncCartSessionWithAttribution();

  const attributionGuest = resolveAttributionGuestSessionId();
  const current = localStorage.getItem(CART_SESSION_KEY)?.trim() || '';
  const previousAttribution = localStorage.getItem(CART_ATTRIBUTION_SESSION_KEY)?.trim() || '';
  const isLegacySharedSession = Boolean(
    current && (current === attributionGuest || current === previousAttribution),
  );
  if (current.startsWith('cart-session-v2_') && !isLegacySharedSession) return current;

  // Las credenciales antiguas podían ser el guestSessionId público de un enlace compartido.
  const randomPart = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const generated = `cart-session-v2_${randomPart}`;
  localStorage.setItem(CART_SESSION_KEY, generated);
  return generated;
};

/** Conserva opciones obligatorias de la petición mientras agrega las dos identidades separadas. */
const cartFetch = (endpoint: string, options: NonNullable<Parameters<typeof apiFetch>[1]>) => {
  const hasToken = Boolean(getAuthToken());
  const guestSessionId = resolveAttributionGuestSessionId();
  return apiFetch(endpoint, {
    ...options,
    useAuth: options.useAuth ?? hasToken,
    logoutOn401: false,
    headers: {
      ...(options.headers || {}),
      'x-session-id': getCartSessionId(),
      // La atribución del enlace viaja separada; no concede acceso al carrito.
      ...(guestSessionId ? { 'x-guest-session-id': guestSessionId } : {}),
    },
  });
};

const normalizeCartItem = (item: BackendCartItem): BackendCartItem => ({
  ...item,
  _id: String(item._id || item.iud || ''),
  productoId: String(item.productoId || ''),
});

/** Id público del carrito o ítem (`iud` en API). */
export const getCarritoPublicId = (cart: { _id?: string; iud?: string } | null | undefined): string =>
  String(cart?._id || cart?.iud || '').trim();

const normalizeCart = (cart: BackendCart): BackendCart => ({
  ...cart,
  _id: String(cart._id || cart.iud || ''),
  items: Array.isArray(cart.items) ? cart.items.map(normalizeCartItem) : [],
});

/** Operaciones de carrito y pago del comprador. */
export const carritoClienteApi = {
  async listarMetodosPagoProducto(carritoId: string): Promise<MetodoPagoPadre[]> {
    if (!carritoId) throw new Error('No se encontro el carrito de la compra.');
    const resp = await cartFetch('/api/carrito/' + encodeURIComponent(carritoId) + '/metodos-pago', { method: 'GET' });
    return (resp?.data ?? []) as MetodoPagoPadre[];
  },

  /** Obtiene el carrito ACTIVO del usuario o crea uno nuevo */
  async obtenerOCrear(): Promise<BackendCart> {
    const resp = await cartFetch('/api/carrito', { method: 'GET' });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Obtiene un carrito por id; devuelve null si el backend responde 404. */
  async obtenerPorIdSeguro(carritoId: string): Promise<
    (BackendCart & {
      datosFacturacion?: DatosFacturacionInvitado | null;
      facturaId?: string | null;
      ventaReferencia?: string | null;
    }) | null
  > {
    try {
      return await this.obtenerPorId(carritoId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err || '');
      if (/\[404\]/i.test(msg) && /carrito no encontrado/i.test(msg)) {
        return null;
      }
      throw err;
    }
  },

  /** Obtiene un carrito por id (incluye COMPLETADO tras pago) */
  async obtenerPorId(carritoId: string): Promise<
    BackendCart & {
      datosFacturacion?: DatosFacturacionInvitado | null;
      facturaId?: string | null;
      ventaReferencia?: string | null;
    }
  > {
    if (isGuestSessionIdMisusedAsCarritoId(carritoId)) {
      return this.obtenerOCrear();
    }
    const resp = await cartFetch(`/api/carrito/${carritoId}`, { method: 'GET' });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Agrega un producto al carrito (crea carrito si no hay id activo). */
  async agregarItem(
    carritoId: string,
    productoId: string,
    cantidad: number,
    options?: { color?: { pantone: string; name: string; hex: string } },
  ): Promise<BackendCart> {
    const cartId = String(carritoId || '').trim();
    const endpoint = cartId ? `/api/carrito/${cartId}/items` : '/api/carrito/items';
    const resp = await cartFetch(endpoint, {
      method: 'POST',
      body: { productoId, cantidad, color: options?.color },
    });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Actualiza la cantidad de un ítem */
  async actualizarCantidad(carritoId: string, itemId: string, cantidad: number): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/items/${itemId}`, {
      method: 'PUT',
      body: { cantidad },
    });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Elimina un ítem del carrito */
  async eliminarItem(carritoId: string, itemId: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/items/${itemId}`, {
      method: 'DELETE',
    });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Vacía todos los ítems del carrito */
  async vaciar(carritoId: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/vaciar`, { method: 'DELETE' });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Aplica un código de descuento */
  async aplicarDescuento(carritoId: string, codigo: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/descuento`, {
      method: 'POST',
      body: { codigo },
    });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Remueve el código de descuento */
  async removerDescuento(carritoId: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/descuento`, { method: 'DELETE' });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Sincroniza precios y stock con inventario actual */
  async sincronizar(carritoId: string): Promise<{ carrito: BackendCart; alertas: CartAlerta[] }> {
    const id = String(carritoId || '').trim();
    if (!id) {
      throw new Error('No hay carrito activo para sincronizar.');
    }
    const resp = await cartFetch(`/api/carrito/${id}/sincronizar`, { method: 'POST' });
    return { carrito: normalizeCart(resp.carrito as BackendCart), alertas: (resp.alertas ?? []) as CartAlerta[] };
  },

  /** Reabre carrito CANCELADO/PENDIENTE_PAGO tras pago fallido → ACTIVO */
  async reabrirTrasPagoFallido(carritoId: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/reabrir-checkout`, { method: 'POST' });
    return normalizeCart(resp.data as BackendCart);
  },

  /**
   * Abandona checkout con pago DECLINED: reabre carrito para generar nuevo pago al volver.
   */
  async abandonarCheckoutPagoDeclinado(carritoId: string): Promise<{ ok: boolean; motivo?: string }> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/abandonar-pago-declinado`, {
      method: 'POST',
    });
    return { ok: Boolean(resp.ok), motivo: String(resp.motivo || '') };
  },

  /** Guarda datos de facturacion de usuario registrado o invitado */
  async guardarDatosFacturacion(carritoId: string, datosFacturacion: DatosFacturacionInvitado): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/facturacion`, {
      method: 'POST',
      body: { datosFacturacion },
    });
    return normalizeCart(resp.data as BackendCart);
  },

  /** Ejecuta el checkout: descuenta inventario y cierra el carrito */
  async checkout(carritoId: string, datosFacturacion?: DatosFacturacionInvitado | null): Promise<CheckoutResult> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/checkout`, {
      method: 'POST',
      body: datosFacturacion ? { datosFacturacion } : {},
    });
    return {
      ...resp,
      carrito: normalizeCart(resp.carrito as BackendCart),
    } as CheckoutResult;
  },

  async ejecutarPagoWompi(
    carritoId: string,
    payload: {
      paymentMethod: 'nequi' | 'card' | 'pse' | 'qr';
      metodoPagoCodigo?: string;
      metodoPagoEtiqueta?: string;
      payment_method?: Record<string, unknown>;
      customer_data?: Record<string, unknown>;
      customer_email?: string;
      /** Token de Cloudflare Turnstile (un solo uso); el backend lo valida antes de procesar el pago. */
      turnstileToken?: string;
    },
  ): Promise<{
    ok?: boolean;
    flow?: string;
    wompiCheckoutUrl?: string | null;
    reference?: string;
    ventaReferencia?: string | null;
    facturaId?: string | null;
    status?: string;
    transactionId?: string;
    transaccion?: { status?: string };
    amount_in_cents?: number;
    qr?: { id?: string | null; image?: string | null; externalIdentifier?: string | null } | null;
  }> {
    return cartFetch(`/api/carrito/${carritoId}/pago/wompi`, {
      method: 'POST',
      body: payload,
    });
  },

  async emitirComprobantePedidoPdf(payload: {
    transactionId: string;
    facturaId?: string;
    ventaReferencia?: string;
    referenciaPago?: string;
    carritoId?: string;
    snapshot: Record<string, unknown>;
  }): Promise<{
    id: string;
    facturaId: string;
    invoiceId?: string | null;
    transactionId: string;
    nombreArchivo: string;
    contenidoHash: string;
    yaExistia: boolean;
    descargaUrl: string;
  }> {
    const resp = await cartFetch('/api/carrito/comprobantes-pedido', {
      method: 'POST',
      body: payload,
    });
    return resp.data as {
      id: string;
      facturaId: string;
      transactionId: string;
      nombreArchivo: string;
      contenidoHash: string;
      yaExistia: boolean;
      descargaUrl: string;
    };
  },

  async descargarComprobantePedidoPdf(transactionId: string): Promise<{
    blob: Blob;
    fileName: string;
  }> {
    const token = getAuthToken();
    const headers: Record<string, string> = {
      'x-session-id': getCartSessionId(),
    };
    if (token) {
      headers.metasploit = token;
      headers.Authorization = `Bearer ${token}`;
    }
    const response = await axiosClient.get(
      `/api/carrito/comprobantes-pedido/${encodeURIComponent(transactionId)}/pdf`,
      { headers, responseType: 'blob', validateStatus: () => true },
    );
    if (response.status < 200 || response.status >= 300) {
      let msg = 'No se pudo descargar el comprobante PDF';
      try {
        const err = JSON.parse(await (response.data as Blob).text());
        msg = err?.msg || msg;
      } catch {
        /* ignore */
      }
      throw new Error(msg);
    }
    const contentType = String(response.headers['content-type'] || '').toLowerCase();
    const blob = response.data as Blob;
    if (!contentType.includes('application/pdf')) {
      let msg = 'El servidor no devolvió un archivo PDF válido';
      try {
        const body = JSON.parse(await blob.text());
        msg = body?.msg || msg;
      } catch {
        /* La respuesta no era JSON ni PDF. */
      }
      throw new Error(msg);
    }
    const signature = await blob.slice(0, 5).text();
    if (signature !== '%PDF-') {
      throw new Error('El comprobante recibido está corrupto o no tiene formato PDF.');
    }
    const disposition = String(response.headers['content-disposition'] || '');
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const fileName = match?.[1] || `pedido-mabs-${transactionId}.pdf`;
    return { blob, fileName };
  },

  async consultarEstadoPagoWompi(
    carritoId: string,
    options?: { transactionId?: string; reference?: string },
  ): Promise<{
    ok?: boolean;
    reference?: string;
    ventaReferencia?: string | null;
    facturaId?: string | null;
    invoiceId?: string | null;
    carritoEstado?: string | null;
    carritoId?: string | null;
    emitidaEn?: string | null;
    fechaFactura?: string | null;
    status?: string;
    transactionId?: string | null;
    amount_in_cents?: number | null;
    currency?: string;
    subtotal?: number | null;
    total?: number | null;
    qr?: { id?: string | null; image?: string | null; externalIdentifier?: string | null } | null;
    /** Motivo que el backend muestra al comprador cuando el pago fue rechazado o quedó en revisión. */
    mensajePago?: string | null;
    datosFacturacion?: DatosFacturacionInvitado | null;
    items?: Array<{
      _id: string;
      productoId: string;
      sku?: string | null;
      nombre: string;
      cantidad: number;
      precioUnitario: number;
      subtotalNeto: number;
      stockDisponible?: number;
      stockSuficiente?: boolean;
      colorPantone?: string | null;
      colorNombre?: string | null;
      colorHex?: string | null;
    }>;
  }> {
    const txId = String(options?.transactionId || '').trim();
    const reference = String(options?.reference || '').trim();
    /**
     * El `id` de Wompi NO es el carrito. Con transactionId/reference el backend resuelve
     * por transacción (ruta sentinel `0`), no por el carrito activo del navegador.
     */
    const idRuta = (txId || reference) ? '0' : (String(carritoId || '').trim() || '0');

    const params = new URLSearchParams();
    if (txId) {
      params.set('transactionId', txId);
      params.set('id', txId);
    }
    if (reference) params.set('reference', reference);
    const qs = params.toString();
    return cartFetch(
      `/api/carrito/${idRuta}/pago/estado${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
    );
  },

  /** Pedidos completados del usuario invitado/cliente autenticado */
  async listarMisPedidos(params: { limit?: number; skip?: number } = {}): Promise<{
    ok?: boolean;
    total: number;
    data: Array<{
      id: string;
      ventaReferencia?: string | null;
      facturaId?: string | null;
      invoiceId?: string | null;
      referenciaPago?: string | null;
      estado: string;
      total: number;
      moneda: string;
      cantidadItems: number;
      items: Array<{ nombre: string; sku?: string | null; cantidad: number; subtotalNeto?: number }>;
      fechaPedido?: string;
      datosFacturacion?: Record<string, unknown> | null;
      seguimiento: PedidoSeguimiento;
    }>;
  }> {
    const qs = new URLSearchParams();
    if (params.limit != null) qs.set('limit', String(params.limit));
    if (params.skip != null) qs.set('skip', String(params.skip));
    const query = qs.toString();
    return apiFetch(`/api/carrito/mis-pedidos${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  /** Cancela el carrito */
  async cancelar(carritoId: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/cancelar`, { method: 'POST' });
    return normalizeCart(resp.data as BackendCart);
  },

  /**
   * Cancela pedido en paso de pago: anula carrito, pedido pendiente, invoice y referencia Wompi.
   */
  async cancelarPedido(carritoId: string): Promise<BackendCart> {
    const resp = await cartFetch(`/api/carrito/${carritoId}/cancelar-pedido`, { method: 'POST' });
    return normalizeCart(resp.data as BackendCart);
  },

  /** @deprecated Usar cancelarPedido */
  async cancelarCompra(carritoId: string): Promise<BackendCart> {
    return this.cancelarPedido(carritoId);
  },
};
