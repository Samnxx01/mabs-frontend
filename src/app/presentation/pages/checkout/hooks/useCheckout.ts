import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '../../../../providers/CartProvider';
import { useAuth } from '../../../../providers/AuthProvider';
import { useCartCheckoutPayment } from '@/app/hooks/useCartCheckoutPayment';
import { useCloudflareGate } from '@/app/hooks/useCloudflareGate';
import { calcularResumenCheckout } from '@/app/services/carrito/resumenCheckout';
import type { ResultadoPago } from '@/app/types/pagos/resultadoPago';

import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

import { clearCachesTrasCompraAprobada, readCheckoutFacturacionHandoff } from '@/app/utils/checkoutSessionCache';
import { persistCheckoutConfirmacion, readCheckoutConfirmacion, type CheckoutConfirmacionPedido } from '@/app/types/checkoutConfirmacion';
import { enriquecerConfirmacionDesdeBackend } from '@/app/utils/checkoutConfirmacionFromBackend';
import { extraerParamsRetornoWompi, CheckoutLocationState } from './checkoutTipos';
import { useTerceroCheckoutEnVivo } from './useTerceroCheckoutEnVivo';
import { useRevisionPedidoCheckout } from './useRevisionPedidoCheckout';
import { useAccionesPedidoCheckout } from './useAccionesPedidoCheckout';
import { useHidratacionPagoCheckout } from './useHidratacionPagoCheckout';
import { useFacturacionCheckout } from './useFacturacionCheckout';
import { useRetornoPagoCheckout } from './useRetornoPagoCheckout';

/**
 * Estado, efectos y acciones de Checkout. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 *
 * Aquí queda el estado compartido y el cableado; cada responsabilidad vive en su propio hook de esta carpeta:
 * revisión del pedido, salidas del pedido, hidratación del pago, facturación y retorno de la pasarela.
 * El orden de las llamadas importa: determina el orden en que se registran los efectos.
 */
export function useCheckout() {
  const navigate = useNavigate();

  const location = useLocation();

  const navigationState = location.state as CheckoutLocationState | null;

  const { user } = useAuth();

  const {
    cartItems,
    cartSummary,
    totalDescuentoCodigo,
    detalleImpuestos,
    totalBackend,
    clearCart,
    ensureBackendCart,
    updateQuantity,
    sincronizar,
    backendCartId,
    loading: cargandoCarrito,
    carritoCancelado,
  } = useCart();

  const datosFacturacionInicial =
    navigationState?.datosFacturacion || readCheckoutFacturacionHandoff();


  const [activeStep, setActiveStep] = useState(() => {
    const confirmacion = readCheckoutConfirmacion();
    return confirmacion ? 2 : 0;
  });

  const [preparing, setPreparing] = useState(false);

  const [billingGuestOpen, setBillingGuestOpen] = useState(false);

  const [datosTerceroSugeridos, setDatosTerceroSugeridos] = useState<Partial<DatosFacturacionInvitado> | null>(null);

  const [facturarATerceroAlterno, setFacturarATerceroAlterno] = useState(
    () => Boolean(datosFacturacionInicial?.esTerceroAlterno),
  );

  const [modalSoloSeleccion, setModalSoloSeleccion] = useState(false);

  const [datosFacturacionSesion, setDatosFacturacionSesion] = useState<DatosFacturacionInvitado | null>(
    () => datosFacturacionInicial || null,
  );

  const [pagoPreparado, setPagoPreparado] = useState(false);

  const [carritoIdPago, setCarritoIdPago] = useState<string | null>(null);

  const [carritoPagoHidratado, setCarritoPagoHidratado] = useState(false);

  const [pedidoConfirmado, setPedidoConfirmado] = useState<CheckoutConfirmacionPedido | null>(
    () => readCheckoutConfirmacion(),
  );


  const { lineaActualizando, cambiarCantidadLinea } = useRevisionPedidoCheckout({
    activeStep,
    backendCartId,
    hayItems: cartItems.length > 0,
    sincronizar,
    updateQuantity,
  });

  // Cambios en la dirección o el perfil de la cuenta mientras se revisa el pedido.
  useTerceroCheckoutEnVivo(
    Boolean(user) && activeStep === 0 && !preparing && !facturarATerceroAlterno && !billingGuestOpen && !pedidoConfirmado,
    setDatosFacturacionSesion,
  );


  const datosFacturacion = datosFacturacionSesion;

  const emailComprador =
    datosFacturacion?.email ||
    user?.correo ||
    // Respaldo para sesiones que traigan el correo como `email` (el tipo User solo declara `correo`).
    (user && 'email' in user && typeof user.email === 'string' ? user.email : '') ||
    '';


  const {
    totalFinal,
    subtotalFinal,
    subtotalBruto,
    descuentoProductos,
    baseGravable,
    ivaIncluido,
    subtotalSinIvaDirecto,
  } = calcularResumenCheckout(cartItems, cartSummary, totalBackend, totalDescuentoCodigo);

  const nombreTercero = datosFacturacion
    ? ('razonSocial' in datosFacturacion
      ? datosFacturacion.razonSocial
      : datosFacturacion.nombreCompleto)
    : '';


  const finalizarCompraAprobada = useCallback(
    async (carritoIdConfirmacion: string, resultado: ResultadoPago): Promise<void> => {
      const fallbackConfirmacion = {
        items: cartItems,
        subtotal: subtotalFinal,
        total: totalFinal,
        datosFacturacion,
        email: emailComprador,
      };

      let snapshot = null;
      if (carritoIdConfirmacion) {
        try {
          snapshot = await enriquecerConfirmacionDesdeBackend(
            carritoIdConfirmacion,
            resultado,
            fallbackConfirmacion,
            12,
          );
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : 'El pago fue aprobado, pero el pedido sigue procesandose.';
          toast.error(message);
          throw error;
        }
      }

      if (!snapshot) {
        throw new Error('No se pudo cargar la confirmación del pedido.');
      }

      persistCheckoutConfirmacion(snapshot);
      setPedidoConfirmado(snapshot);
      setDatosFacturacionSesion(null);
      setCarritoIdPago(null);
      setPagoPreparado(false);
      clearCachesTrasCompraAprobada();
      await clearCart();
      setActiveStep(2);
      toast.success('¡Pago aprobado! Tu pedido fue confirmado.');
    },
    [
      cartItems,
      clearCart,
      datosFacturacion,
      emailComprador,
      subtotalFinal,
      totalFinal,
    ],
  );


  const onPagoResultado = async (resultado: ResultadoPago): Promise<void> => {
    if (resultado.estado === 'aprobada') {
      const cid = resultado.carritoId || carritoIdPago || backendCartId || '';
      await finalizarCompraAprobada(cid, resultado);
      return;
    }
    if (resultado.estado === 'pendiente') {
      toast.info('Pago pendiente. Completa la aprobación en Nequi o revisa tu correo.');
      return;
    }
    if (resultado.estado === 'rechazada') {
      return;
    }
    toast.error('El pago no fue aprobado. Intenta con otro método.');
  };


  const {
    loading: paying,
    monitoreandoPago,
    pagoEnviadoAWompi,
    pagoRechazado,
    mensajePagoRechazado,
    qrPago,
    formDataForMembershipUi,
    handleFormChange,
    handlePayment,
    verificarEstadoPagoAhora,
    reintentarPago,
    resetTrasCancelarPedido,
    mostrarPagoRechazado,
    captcha,
  } = useCartCheckoutPayment(
    carritoPagoHidratado ? (carritoIdPago || backendCartId) : null,
    emailComprador,
    datosFacturacion,
    onPagoResultado,
    { monitoreoActivo: activeStep === 1 && pagoPreparado && carritoPagoHidratado && !carritoCancelado },
  );

  const cloudflareGate = useCloudflareGate(captcha, handlePayment);


  const {
    cancelandoPedido,
    pagoRechazadoRef,
    backendCartIdRef,
    salirTrasPagoDeclinado,
    cancelarPedidoActivo,
    reintentarPagoDeclinado,
  } = useAccionesPedidoCheckout({
    carritoIdPago,
    backendCartId,
    pagoRechazado,
    reintentarPago,
    resetTrasCancelarPedido,
    clearCart,
    navigate,
    setPagoPreparado,
    setCarritoIdPago,
    setActiveStep,
    setDatosFacturacionSesion,
  });


  useHidratacionPagoCheckout({
    search: location.search,
    mostrarPagoRechazado,
    backendCartIdRef,
    setCarritoPagoHidratado,
    setCarritoIdPago,
    setDatosFacturacionSesion,
    setPagoPreparado,
    setActiveStep,
  });


  const {
    resolverCarritoIdParaCheckout,
    continuarConDatosFacturacion,
    solicitarTerceroParaPago,
    seleccionarTerceroAlterno,
  } = useFacturacionCheckout({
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
  });


  useRetornoPagoCheckout({
    location,
    navigate,
    activeStep,
    pedidoConfirmado,
    totalFinal,
    emailComprador,
    finalizarCompraAprobada,
    mostrarPagoRechazado,
    setPedidoConfirmado,
    setPreparing,
    setCarritoPagoHidratado,
    setCarritoIdPago,
    setPagoPreparado,
    setActiveStep,
  });


  const retornoPago = extraerParamsRetornoWompi(location.search);

  return {
    navigate,
    cambiarCantidadLinea,
    datosFacturacion,
    totalFinal,
    subtotalBruto,
    descuentoProductos,
    baseGravable,
    ivaIncluido,
    subtotalSinIvaDirecto,
    nombreTercero,
    cloudflareGate,
    pagoRechazadoRef,
    salirTrasPagoDeclinado,
    cancelarPedidoActivo,
    reintentarPagoDeclinado,
    resolverCarritoIdParaCheckout,
    continuarConDatosFacturacion,
    solicitarTerceroParaPago,
    seleccionarTerceroAlterno,
    retornoPago,
    activeStep,
    setActiveStep,
    preparing,
    setPreparing,
    billingGuestOpen,
    setBillingGuestOpen,
    datosTerceroSugeridos,
    facturarATerceroAlterno,
    setFacturarATerceroAlterno,
    modalSoloSeleccion,
    setModalSoloSeleccion,
    datosFacturacionSesion,
    setDatosFacturacionSesion,
    pagoPreparado,
    cancelandoPedido,
    carritoIdPago,
    pedidoConfirmado,
    lineaActualizando,
    user,
    cartItems,
    totalDescuentoCodigo,
    detalleImpuestos,
    backendCartId,
    cargandoCarrito,
    carritoCancelado,
    paying,
    monitoreandoPago,
    pagoEnviadoAWompi,
    pagoRechazado,
    mensajePagoRechazado,
    qrPago,
    formDataForMembershipUi,
    handleFormChange,
    verificarEstadoPagoAhora,
    captcha,
  };
}
