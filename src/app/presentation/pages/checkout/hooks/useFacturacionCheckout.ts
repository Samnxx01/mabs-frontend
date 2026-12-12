import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { Location, NavigateFunction } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { themeColor } from '@/app/utils/themeColors';
import carritoService from '@/app/services/carritoService';
import { prepararCarritoParaPago, resolverCarritoIdParaCheckout } from '@/app/services/carrito/preparacionPagoCheckout';
import terceroService from '@/app/services/terceroService';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { CHECKOUT_PAYMENT_PATH } from '@/app/services/checkoutNavigation';
import { beginCheckoutLoginFlow } from '@/app/services/checkoutLoginFlowService';
import { hydrateGeneradorEnlaceVentasAttribution } from '@/app/services/generadorEnlaceVentasFlow';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import {
  clearCheckoutFacturacionHandoff,
  clearDatosFacturacionInvitado,
  persistCarritoIdPago,
  readCarritoIdPagoPersistido,
} from '@/app/utils/checkoutSessionCache';
import type { CheckoutConfirmacionPedido } from '@/app/types/checkoutConfirmacion';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';
import type { User } from '@/types/common';
import type { CheckoutLocationState } from './checkoutTipos';

interface Parametros {
  location: Location;
  navigate: NavigateFunction;
  user: User | null;
  activeStep: number;
  backendCartId: string | null;
  pedidoConfirmado: CheckoutConfirmacionPedido | null;
  datosFacturacionSesion: DatosFacturacionInvitado | null;
  facturarATerceroAlterno: boolean;
  ensureBackendCart: () => Promise<string | null>;
  setActiveStep: Dispatch<SetStateAction<number>>;
  setPreparing: Dispatch<SetStateAction<boolean>>;
  setBillingGuestOpen: Dispatch<SetStateAction<boolean>>;
  setDatosTerceroSugeridos: Dispatch<SetStateAction<Partial<DatosFacturacionInvitado> | null>>;
  setFacturarATerceroAlterno: Dispatch<SetStateAction<boolean>>;
  setModalSoloSeleccion: Dispatch<SetStateAction<boolean>>;
  setDatosFacturacionSesion: Dispatch<SetStateAction<DatosFacturacionInvitado | null>>;
  setPagoPreparado: Dispatch<SetStateAction<boolean>>;
  setCarritoIdPago: Dispatch<SetStateAction<string | null>>;
  setCarritoPagoHidratado: Dispatch<SetStateAction<boolean>>;
}

/**
 * Tercero de facturación del checkout: lo resuelve (cuenta, carrito o formulario) y prepara el pago con él.
 * @param parametros Estado de facturación del checkout, sesión y actualizadores.
 * @returns Acciones de facturación que usa la pantalla.
 */
export function useFacturacionCheckout({
  location,
  navigate,
  user,
  activeStep,
  backendCartId,
  pedidoConfirmado,
  datosFacturacionSesion,
  facturarATerceroAlterno,
  ensureBackendCart,
  setActiveStep,
  setPreparing,
  setBillingGuestOpen,
  setDatosTerceroSugeridos,
  setFacturarATerceroAlterno,
  setModalSoloSeleccion,
  setDatosFacturacionSesion,
  setPagoPreparado,
  setCarritoIdPago,
  setCarritoPagoHidratado,
}: Parametros) {
  const prepararPago = async (datos: DatosFacturacionInvitado): Promise<boolean> => {
    const preparacion = await prepararCarritoParaPago(datos, ensureBackendCart);
    if (!preparacion.ok) {
      toast.error(preparacion.mensaje);
      return false;
    }
    setDatosFacturacionSesion(preparacion.datosPersistidos);
    setCarritoIdPago(preparacion.idPago);
    persistCarritoIdPago(preparacion.idPago);
    setCarritoPagoHidratado(true);
    setPagoPreparado(true);
    return true;
  };


  const continuarConDatosFacturacion = async (datos: DatosFacturacionInvitado): Promise<void> => {
    setDatosFacturacionSesion(datos);
    clearDatosFacturacionInvitado();
    setPreparing(true);
    try {
      const ok = await prepararPago(datos);
      if (ok) {
        clearCheckoutFacturacionHandoff();
        setActiveStep(1);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo preparar el pago');
    } finally {
      setPreparing(false);
    }
  };


  const solicitarTerceroParaPago = async (): Promise<void> => {
    /**
     * El tercero alterno es una decisión explícita del comprador. Si no eligió
     * esa opción, continuar siempre resuelve el tercero registrado y nunca abre
     * el formulario de facturación.
     */
    if (facturarATerceroAlterno) {
      if (datosFacturacionSesion?.esTerceroAlterno) {
        await continuarConDatosFacturacion(datosFacturacionSesion);
        return;
      }
      setModalSoloSeleccion(true);
      setDatosTerceroSugeridos(null);
      setBillingGuestOpen(true);
      return;
    }

    if (datosFacturacionSesion && !datosFacturacionSesion.esTerceroAlterno) {
      await continuarConDatosFacturacion(datosFacturacionSesion);
      return;
    }

    if (user) {
      setPreparing(true);
      try {
        // Siempre se consulta el tercero asociado a la cuenta: no se reutiliza el de un carrito anterior.
        const contexto = await terceroService.obtenerMiContextoFacturacion();
        if (contexto.datosFacturacion) {
          await continuarConDatosFacturacion({
            ...contexto.datosFacturacion,
            esTerceroAlterno: false,
          });
          return;
        }
        // Sin tercero (o incompleto): se abre el registro con los datos que ya se conocen.
        setDatosTerceroSugeridos(contexto.datosSugeridos || null);
        setFacturarATerceroAlterno(false);
        setModalSoloSeleccion(false);
        setBillingGuestOpen(true);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'No se pudo validar el tercero del usuario.');
      } finally {
        setPreparing(false);
      }
      return;
    }

    if (!user) {
      const esGenerador = await hydrateGeneradorEnlaceVentasAttribution(location.search);
      if (esGenerador) {
        setBillingGuestOpen(true);
        return;
      }

      const result = await Swal({
        title: 'Datos para facturación',
        text: 'Indica el tercero que figurará en la factura o inicia sesión.',
        icon: 'info',
        showCloseButton: true,
        showCancelButton: true,
        confirmButtonColor: themeColor('primary'),
        cancelButtonColor: themeColor('destructive'),
        confirmButtonText: 'Ir a Login',
        cancelButtonText: 'Completar datos',
      });
      if (result.isConfirmed) {
        const flow = beginCheckoutLoginFlow('checkout', CHECKOUT_PAYMENT_PATH);
        navigate(getGovernedLoginPath(), { state: { checkoutFlowId: flow?.flowId } });
        return;
      }
      if (!(result.isDismissed && result.dismiss === 'cancel')) return;
    }
    setFacturarATerceroAlterno(false);
    setModalSoloSeleccion(false);
    setBillingGuestOpen(true);
  };


  const seleccionarTerceroAlterno = (): void => {
    setFacturarATerceroAlterno(true);
    setModalSoloSeleccion(true);
    setDatosTerceroSugeridos(null);
    setBillingGuestOpen(true);
  };


  useEffect(() => {
    capturePublicAttributionFromSearch(location.search);
    clearDatosFacturacionInvitado();
    const state = location.state as CheckoutLocationState | null;
    if (!state?.datosFacturacion && !state?.openPayment) return;

    if (state.datosFacturacion) {
      setDatosFacturacionSesion(state.datosFacturacion);
      setFacturarATerceroAlterno(Boolean(state.datosFacturacion.esTerceroAlterno));
    }
    if (state.openPayment && state.datosFacturacion) {
      void continuarConDatosFacturacion(state.datosFacturacion);
    } else if (state.openPayment) {
      void solicitarTerceroParaPago();
    }
    navigate(location.pathname, { replace: true, state: {} });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  /**
   * Cambio de sesión (iniciar/cerrar sesión o cambiar de cuenta) con el checkout abierto: el tercero resuelto con
   * la identidad anterior se descarta y se vuelve a resolver con la actual, sea vista pública o privada.
   */
  const sesionActualId = String(user?._id || user?.id || user?.iud || '');

  const sesionPrevia = useRef(sesionActualId);

  useEffect(() => {
    if (sesionPrevia.current === sesionActualId) return;
    sesionPrevia.current = sesionActualId;
    if (pedidoConfirmado) return;
    clearCheckoutFacturacionHandoff();
    clearDatosFacturacionInvitado();
    setDatosFacturacionSesion(null);
    setFacturarATerceroAlterno(false);
    setDatosTerceroSugeridos(null);
    setModalSoloSeleccion(false);
    setPagoPreparado(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesionActualId]);


  /**
   * La ruta dinamica puede descartar `location.state`. En ese caso recuperamos
   * primero el tercero ya guardado en el carrito y, como respaldo, el tercero
   * relacionado con la cuenta autenticada. El usuario no tiene que elegirlo.
   */
  useEffect(() => {
    if (
      activeStep !== 0
      || datosFacturacionSesion
      || pedidoConfirmado
      || facturarATerceroAlterno
    ) return undefined;

    let cancelled = false;
    (async () => {
      try {
        // Con sesión el tercero sale siempre de la cuenta (nunca de un carrito ni de un valor guardado).
        if (user) {
          const contexto = await terceroService.obtenerMiContextoFacturacion();
          if (cancelled) return;
          if (contexto.datosFacturacion) {
            setDatosFacturacionSesion({
              ...contexto.datosFacturacion,
              esTerceroAlterno: false,
            });
            setFacturarATerceroAlterno(false);
            return;
          }
          // Sin tercero asociado: el comprador debe registrarlo antes de pagar (ver solicitarTerceroParaPago).
          setDatosTerceroSugeridos(contexto.datosSugeridos || null);
          return;
        }

        // Invitado: solo vale lo que él mismo dejó en el carrito de esta sesión.
        const carritoId = backendCartId || readCarritoIdPagoPersistido();
        if (!carritoId) return;
        const carrito = await carritoService.obtenerPorIdSeguro(carritoId);
        if (cancelled) return;
        const datosCarrito = carrito?.datosFacturacion as DatosFacturacionInvitado | null | undefined;
        if (datosCarrito && !datosCarrito.esTerceroAlterno) {
          setDatosFacturacionSesion({ ...datosCarrito, esTerceroAlterno: false });
          setFacturarATerceroAlterno(false);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : 'No se pudo cargar el tercero de facturacion.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    activeStep,
    backendCartId,
    datosFacturacionSesion,
    facturarATerceroAlterno,
    pedidoConfirmado,
    user,
    setDatosFacturacionSesion,
    setDatosTerceroSugeridos,
    setFacturarATerceroAlterno,
  ]);

  return {
    resolverCarritoIdParaCheckout: (): Promise<string | null> => resolverCarritoIdParaCheckout(ensureBackendCart),
    continuarConDatosFacturacion,
    solicitarTerceroParaPago,
    seleccionarTerceroAlterno,
  };
}
