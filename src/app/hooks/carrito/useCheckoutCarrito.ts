/**
 * Flujo de la página del carrito hacia checkout y datos de facturación, movido tal cual desde Carrito.tsx
 * (§ Componentes sin lógica).
 */
import { useRef, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { themeColor } from '@/app/utils/themeColors';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import {
  buildCheckoutNavigationState,
  getCheckoutPaymentPath,
} from '@/app/services/checkoutNavigation';
import { beginCheckoutLoginFlow } from '@/app/services/checkoutLoginFlowService';
import carritoService, { getCarritoPublicId } from '@/app/services/carritoService';
import terceroService from '@/app/services/terceroService';
import { hydrateGeneradorEnlaceVentasAttribution } from '@/app/services/generadorEnlaceVentasFlow';
import { comoTerceroRegistrado } from '@/app/services/carrito/datosFacturacionRegistrados';
import {
  persistCarritoIdPago,
  persistCheckoutFacturacionHandoff,
} from '@/app/utils/checkoutSessionCache';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

type Contexto = {
  user: unknown;
  backendCartId: string | null;
  ensureBackendCart: () => Promise<string | null>;
  navigate: NavigateFunction;
};

export function useCheckoutCarrito({ user, backendCartId, ensureBackendCart, navigate }: Contexto) {
  const navegandoRef = useRef(false);
  const [billingGuestOpen, setBillingGuestOpen] = useState(false);
  const [datosSugeridos, setDatosSugeridos] = useState<Partial<DatosFacturacionInvitado> | null>(null);

  /** Botón «Proceder al Pago»: decide entre pedir datos de facturación, ir a login o ir directo al pago. */
  const handleProceedToCheckout = async (): Promise<void> => {
    if (navegandoRef.current) return;
    navegandoRef.current = true;
    try {
    if (!user) {
      const esGenerador = await hydrateGeneradorEnlaceVentasAttribution(getNavigationSearch());
      if (esGenerador) {
        setBillingGuestOpen(true);
        return;
      }

      const result = await Swal({
        title: 'Iniciar Sesión Requerido',
        text: 'Necesitas iniciar sesión para continuar con la compra.',
        icon: 'info',
        showCloseButton: true,
        showCancelButton: true,
        confirmButtonColor: themeColor('primary'),
        cancelButtonColor: themeColor('destructive'),
        confirmButtonText: 'Ir a Login',
        cancelButtonText: 'Seguir sin registrarse',
      });
      if (result.isConfirmed) {
        const flow = beginCheckoutLoginFlow('carrito', '/checkout');
        navigate(getGovernedLoginPath(), { state: { checkoutFlowId: flow?.flowId } });
      }
      if (result.isDismissed && result.dismiss === 'cancel') setBillingGuestOpen(true);
      return;
    }
    try {
      const contexto = await terceroService.obtenerMiContextoFacturacion();
      // La cuenta precarga la factura, pero permite elegir otro destinatario.
      setDatosSugeridos(contexto.datosFacturacion || contexto.datosSugeridos || null);
      setBillingGuestOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo validar el tercero del usuario.');
    }

    } finally { navegandoRef.current = false; }
  };

  /** Guarda en el carrito los datos de facturación del modal y continúa al pago. */
  const guardarFacturacionInvitado = async (datosFacturacion: DatosFacturacionInvitado): Promise<void> => {
    if (navegandoRef.current) return;
    navegandoRef.current = true;
    try {
    try {
      const carritoId = backendCartId || await ensureBackendCart();
      if (!carritoId) throw new Error('No se encontró el carrito para guardar la facturación.');
      const datosRegistrados = datosFacturacion.esTerceroAlterno ? datosFacturacion : comoTerceroRegistrado(datosFacturacion);
      const carritoActualizado = await carritoService.guardarDatosFacturacion(
        carritoId,
        datosRegistrados,
      );
      const datosPersistidos = carritoActualizado.datosFacturacion || datosRegistrados;
      const carritoIdPersistido = getCarritoPublicId(carritoActualizado) || carritoId;
      persistCarritoIdPago(carritoIdPersistido);
      persistCheckoutFacturacionHandoff(datosPersistidos);
      setBillingGuestOpen(false);
      navigate(getCheckoutPaymentPath(), {
        state: buildCheckoutNavigationState({
          datosFacturacion: datosPersistidos,
        }),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tercero.');
    }

    } finally { navegandoRef.current = false; }
  };

  return {
    billingGuestOpen,
    setBillingGuestOpen,
    datosSugeridos,
    handleProceedToCheckout,
    guardarFacturacionInvitado,
  };
}
