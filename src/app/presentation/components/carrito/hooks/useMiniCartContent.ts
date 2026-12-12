/**
 * Datos y acciones del mini carrito: líneas visibles y paso al checkout (con facturación si hay sesión).
 */
import { useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import { appendPublicAttributionToInternalPath, capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { hydrateGeneradorEnlaceVentasAttribution } from '@/app/services/generadorEnlaceVentasFlow';
import { buildCheckoutNavigationState, getCheckoutPaymentPath } from '@/app/services/checkoutNavigation';
import terceroService from '@/app/services/terceroService';
import { persistCheckoutFacturacionHandoff } from '@/app/utils/checkoutSessionCache';
import { getAuthToken } from '@/app/services/sesionService';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';
import type { CartProductGroup } from '../cartColorQtyCache';
import { useMiniCartEnVivo } from './useMiniCartEnVivo';

/**
 * @param groups Productos del carrito agrupados.
 * @param maxVisibleProducts Tope de productos que se listan.
 */
export function useMiniCartContent(groups: CartProductGroup[], maxVisibleProducts: number) {
  const navigate = useNavigate();
  useMiniCartEnVivo();
  const [billingOpen, setBillingOpen] = useState(false);
  const [datosSugeridos, setDatosSugeridos] = useState<Partial<DatosFacturacionInvitado> | null>(null);
  const visibleGroups = groups.slice(0, maxVisibleProducts);
  const hiddenCount = Math.max(0, groups.length - visibleGroups.length);

  const continuarCheckout = (datosFacturacion?: DatosFacturacionInvitado): void => {
    if (datosFacturacion) persistCheckoutFacturacionHandoff(datosFacturacion);
    navigate(getCheckoutPaymentPath(), { state: buildCheckoutNavigationState({ datosFacturacion }) });
  };

  const finalizarCompra = async (): Promise<void> => {
    capturePublicAttributionFromSearch(getNavigationSearch());
    await hydrateGeneradorEnlaceVentasAttribution(getNavigationSearch());
    if (!getAuthToken()) {
      continuarCheckout();
      return;
    }
    try {
      const contexto = await terceroService.obtenerMiContextoFacturacion();
      if (contexto.existeTercero && contexto.datosFacturacion) {
        continuarCheckout(contexto.datosFacturacion);
        return;
      }
      setDatosSugeridos(contexto.datosSugeridos || null);
      setBillingOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo validar el tercero del usuario.');
    }
  };

  /** Continúa al checkout con los datos capturados en el modal. */
  const confirmarFacturacion = (datos: DatosFacturacionInvitado): void => {
    setBillingOpen(false);
    continuarCheckout(datos);
  };

  const verCarrito = (): void => { navigate(appendPublicAttributionToInternalPath('/carrito')); };

  return {
    billingOpen, setBillingOpen, datosSugeridos, visibleGroups, hiddenCount,
    finalizarCompra, confirmarFacturacion, verCarrito,
  };
}
