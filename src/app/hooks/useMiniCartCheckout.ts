import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { hydrateGeneradorEnlaceVentasAttribution } from '@/app/services/generadorEnlaceVentasFlow';
import { buildCheckoutNavigationState, getCheckoutPaymentPath } from '@/app/services/checkoutNavigation';
import terceroService from '@/app/services/terceroService';
import { persistCheckoutFacturacionHandoff } from '@/app/utils/checkoutSessionCache';
import { getAuthToken } from '@/app/services/sesionService';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

/** Coordina la entrada al checkout conservando la facturacion y atribucion del carrito. */
export function useMiniCartCheckout(onCheckoutNavigation?: () => void) {
  const navegandoRef = useRef(false);
  const navigate = useNavigate();
  const [permitirOtro, setPermitirOtro] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [datosSugeridos, setDatosSugeridos] = useState<Partial<DatosFacturacionInvitado> | null>(null);

  const continuarCheckout = (datosFacturacion?: DatosFacturacionInvitado): void => {
    if (datosFacturacion) persistCheckoutFacturacionHandoff(datosFacturacion);
    onCheckoutNavigation?.();
    navigate(getCheckoutPaymentPath(), { state: buildCheckoutNavigationState({ datosFacturacion }) });
  };

  const finalizarCompra = async (): Promise<void> => {
    if (navegandoRef.current) return;
    navegandoRef.current = true;
    try {
    capturePublicAttributionFromSearch(getNavigationSearch());
    await hydrateGeneradorEnlaceVentasAttribution(getNavigationSearch());
    if (!getAuthToken()) {
      continuarCheckout();
      return;
    }
    try {
      const contexto = await terceroService.obtenerMiContextoFacturacion();
      // Siempre permite confirmar la identidad fiscal y elegir un destinatario alterno.
      setPermitirOtro(true);
      setDatosSugeridos(contexto.datosFacturacion || contexto.datosSugeridos || null);
      setBillingOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo validar el tercero del usuario.');
    }

    } finally { navegandoRef.current = false; }
  };

  return { permitirOtro, navigate, billingOpen, setBillingOpen, datosSugeridos, continuarCheckout, finalizarCompra };
}
