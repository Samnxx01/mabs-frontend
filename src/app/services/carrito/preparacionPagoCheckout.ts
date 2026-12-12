/**
 * @module
 * Deja el carrito listo para pagar desde el checkout: elige el carrito del pedido, lo reabre si hace falta y guarda
 * en él los datos de facturación. Sin estado de React; la pantalla decide qué mostrar con el resultado.
 */
import carritoService, { getCarritoPublicId } from '@/app/services/carritoService';
import { clearCheckoutConfirmacion } from '@/app/types/checkoutConfirmacion';
import { clearWompiRetornoContext, limpiarSesionCarritoObsoleto, readCarritoIdPagoPersistido } from '@/app/utils/checkoutSessionCache';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

/** Resultado de preparar el pago: los datos guardados, o el mensaje que se debe mostrar al comprador. */
export type PreparacionPago =
  | { ok: true; idPago: string; datosPersistidos: DatosFacturacionInvitado }
  | { ok: false; mensaje: string };

/**
 * Elige el carrito sobre el que se va a pagar: el persistido si sigue siendo válido (reabriéndolo si estaba
 * cancelado) y, si no, el carrito activo.
 * @param ensureBackendCart Obtiene o crea el carrito activo.
 * @returns Id del carrito o null si no hay ninguno.
 */
export const resolverCarritoIdParaCheckout = async (
  ensureBackendCart: () => Promise<string | null>,
): Promise<string | null> => {
  const persistido = readCarritoIdPagoPersistido();
  if (persistido) {
    const cart = await carritoService.obtenerPorIdSeguro(persistido);
    if (!cart) {
      limpiarSesionCarritoObsoleto();
    } else {
      const id = getCarritoPublicId(cart);
      const estado = String(cart.estado || '').toUpperCase();
      const tieneItems = (cart.items?.length ?? 0) > 0;
      if (id && tieneItems && (estado === 'ACTIVO' || estado === 'PENDIENTE_PAGO')) {
        const ventaEstado = String(cart.estadoVentaReferencia || '').toUpperCase();
        if (estado === 'ACTIVO' && ventaEstado === 'PENDIENTE') return id;
        if (estado === 'ACTIVO' && !ventaEstado) return id;
        if (estado === 'PENDIENTE_PAGO') return id;
      }
      if (id && estado === 'CANCELADO' && tieneItems) {
        const reabierto = await carritoService.reabrirTrasPagoFallido(id);
        return getCarritoPublicId(reabierto) || id;
      }
      limpiarSesionCarritoObsoleto();
    }
  }

  const idActivo = await ensureBackendCart();
  if (!idActivo) return null;

  const cartActivo = await carritoService.obtenerPorIdSeguro(idActivo);
  if (cartActivo && (cartActivo.items?.length ?? 0) > 0) return idActivo;

  return idActivo;
};

/**
 * Guarda los datos de facturación en el carrito que se va a pagar.
 * @param datos Datos de facturación elegidos por el comprador.
 * @param ensureBackendCart Obtiene o crea el carrito activo.
 * @returns Carrito y datos persistidos, o el mensaje de error esperado. Los fallos de red se propagan.
 */
export const prepararCarritoParaPago = async (
  datos: DatosFacturacionInvitado,
  ensureBackendCart: () => Promise<string | null>,
): Promise<PreparacionPago> => {
  // No borrar cart_images/cart_colors: la confirmación aún los necesita tras el pago.
  clearCheckoutConfirmacion();
  clearWompiRetornoContext();
  let id = await resolverCarritoIdParaCheckout(ensureBackendCart);
  if (!id) {
    return { ok: false, mensaje: 'No se encontró el carrito.' };
  }
  const cartPrevio = await carritoService.obtenerPorIdSeguro(id);
  if (!cartPrevio) {
    limpiarSesionCarritoObsoleto();
    return { ok: false, mensaje: 'El carrito del pedido ya no existe. Vuelve al carrito e intenta de nuevo.' };
  }
  if (String(cartPrevio.estado || '').toUpperCase() === 'CANCELADO') {
    const reabierto = await carritoService.reabrirTrasPagoFallido(id);
    id = getCarritoPublicId(reabierto) || id;
  }
  const carritoActualizado = await carritoService.guardarDatosFacturacion(id, datos);
  const datosPersistidos = carritoActualizado.datosFacturacion || datos;
  const idPago = getCarritoPublicId(carritoActualizado) || id;
  return { ok: true, idPago, datosPersistidos };
};
