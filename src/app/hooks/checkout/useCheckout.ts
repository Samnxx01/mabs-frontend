import { clearCheckoutSessionCompleta } from '@/app/utils/checkoutSessionCache';
import { useCallback, useEffect, useRef, useState } from 'react';
import { themeColor } from '@/app/utils/themeColors';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { type CartItem } from '@/types/common';
import { useCart } from "@/app/providers/CartProvider";
import { useAuth } from "@/app/providers/AuthProvider";
import carritoService, { getCarritoPublicId } from "@/app/services/carritoService";
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { CHECKOUT_PAYMENT_PATH } from '@/app/services/checkoutNavigation';
import { beginCheckoutLoginFlow } from '@/app/services/checkoutLoginFlowService';
import { useCartCheckoutPayment } from '@/app/hooks/useCartCheckoutPayment';
import { useCloudflareGate } from '@/app/hooks/useCloudflareGate';
import { type ResultadoPago } from '@/app/types/resultadoPago';
import { type DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';
import { clearCachesTrasCompraAprobada, clearCheckoutFacturacionHandoff, clearDatosFacturacionInvitado, clearWompiRetornoContext, isCheckoutDeclinadoActivo, limpiarSesionCarritoObsoleto, persistWompiRetornoContext, persistCarritoIdPago, readCheckoutFacturacionHandoff, readCarritoIdPagoPersistido, readWompiRetornoContext } from '@/app/utils/checkoutSessionCache';
import { syncCartSessionWithAttribution } from '@/app/utils/cartSessionAttribution';
import { hydrateGeneradorEnlaceVentasAttribution } from '@/app/services/generadorEnlaceVentasFlow';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import terceroService from '@/app/services/terceroService';
import { clearCheckoutConfirmacion, persistCheckoutConfirmacion, readCheckoutConfirmacion, type CheckoutConfirmacionPedido } from '@/app/types/checkoutConfirmacion';
import { enriquecerConfirmacionDesdeBackend } from '@/app/utils/checkoutConfirmacionFromBackend';
import { wompiStatusToEstadoPago } from '@/app/utils/wompiPaymentStatus';
import { abandonarPedidoTrasPagoDeclinado, cancelarPedidoCheckout, ejecutarSalidaPedidoCheckout } from '@/app/utils/checkoutPedidoSalida';
import { extraerParamsRetornoWompi, CheckoutLocationState } from "@/app/services/checkout/checkoutPresentacion.ts";

/**
 * Estado, efectos y acciones de Checkout. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useCheckout() {
  const preparandoRef = useRef(false);
  const solicitandoRef = useRef(false);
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

  const [cancelandoPedido, setCancelandoPedido] = useState(false);

  const [carritoIdPago, setCarritoIdPago] = useState<string | null>(null);

  const [carritoPagoHidratado, setCarritoPagoHidratado] = useState(false);

  const [pedidoConfirmado, setPedidoConfirmado] = useState<CheckoutConfirmacionPedido | null>(
    () => readCheckoutConfirmacion(),
  );


  /** Línea del carrito con cambio de cantidad en curso (evita doble clic y desincronización). */
  const [lineaActualizando, setLineaActualizando] = useState<string | null>(null);


  const cambiarCantidadLinea = useCallback(
    async (item: CartItem, nuevaCantidad: number): Promise<void> => {
      if (lineaActualizando || nuevaCantidad === item.quantity) return;
      if (nuevaCantidad < 1) return;
      const key = String(item.backendItemId || item.id);
      setLineaActualizando(key);
      try {
        await updateQuantity(item.id, item.color?.pantone, nuevaCantidad, item.backendItemId);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'No se pudo actualizar la cantidad');
        // Re-alinear la pantalla con el estado real del carrito en el backend.
        try { await sincronizar(); } catch { /* sin conexión */ }
      } finally {
        setLineaActualizando(null);
      }
    },
    [lineaActualizando, sincronizar, updateQuantity],
  );


  /**
   * Mantiene la revisión sincronizada con el carrito real: cambios hechos desde el
   * ícono del carrito (navbar) u otra pestaña se reflejan al volver el foco.
   */
  useEffect(() => {
    if (activeStep !== 0) return undefined;
    const resync = (): void => {
      if (document.visibilityState === 'hidden' || !backendCartId) return;
      void sincronizar().catch(() => { /* sin conexión */ });
    };
    window.addEventListener('focus', resync);
    document.addEventListener('visibilitychange', resync);
    return () => {
      window.removeEventListener('focus', resync);
      document.removeEventListener('visibilitychange', resync);
    };
  }, [activeStep, backendCartId, sincronizar]);


  const datosFacturacion = datosFacturacionSesion;

  const emailComprador =
    datosFacturacion?.email ||
    user?.correo ||
    user?.email ||
    '';


  const totalFinal = cartItems.length === 0 ? 0 : totalBackend > 0 ? totalBackend : cartSummary.total;

  const subtotalFinal = cartSummary.subtotal > 0 ? cartSummary.subtotal : totalFinal;

  const subtotalBruto = cartItems.reduce(
    (total, item) => total + Number(item.grossSubtotal ?? item.price * item.quantity),
    0,
  );

  const subtotalNetoProductos = cartItems.reduce(
    (total, item) => total + Number(item.netSubtotal ?? item.price * item.quantity),
    0,
  );

  const descuentoProductos = Math.max(0, subtotalBruto - subtotalNetoProductos);

  // La base de cada ítem ya viene sin el IVA incluido (precio final) y con el descuento por código
  // repartido; sumarlas hace que Base + impuestos cuadre con el total. Sin esos datos, se usa el neto.
  const itemsConBase = cartItems.filter((item) => item.baseImponible !== undefined && item.baseImponible !== null);

  const baseGravable = itemsConBase.length === cartItems.length && cartItems.length > 0
    ? Math.max(0, cartItems.reduce((total, item) => total + Number(item.baseImponible || 0), 0))
    : Math.max(0, subtotalNetoProductos - totalDescuentoCodigo);

  // IVA incluido en el precio: la base es menor que el neto, así que el "subtotal" visible debe ser la base sin IVA.
  const ivaIncluido = baseGravable < subtotalNetoProductos - totalDescuentoCodigo;

  const hayDescuentos = descuentoProductos > 0 || totalDescuentoCodigo > 0;

  const subtotalSinIvaDirecto = ivaIncluido && !hayDescuentos;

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


  const pagoRechazadoRef = useRef(pagoRechazado);

  const carritoIdPagoRef = useRef(carritoIdPago);

  const backendCartIdRef = useRef(backendCartId);

  pagoRechazadoRef.current = pagoRechazado;

  carritoIdPagoRef.current = carritoIdPago;

  backendCartIdRef.current = backendCartId;


  const resolverCarritoIdPedido = useCallback(
    (): string | null => carritoIdPago || backendCartId || null,
    [backendCartId, carritoIdPago],
  );


  const resetUiOtroPedidoTrasDeclined = useCallback(() => {
    reintentarPago();
    setPagoPreparado(false);
    setCarritoIdPago(null);
    setActiveStep(0);
  }, [reintentarPago]);


  const resetUiPedidoCancelado = useCallback(() => {
    resetTrasCancelarPedido();
    setPagoPreparado(false);
    setCarritoIdPago(null);
    setDatosFacturacionSesion(null);
    setActiveStep(0);
  }, [resetTrasCancelarPedido]);


  /** Escenario 1 DECLINED: sale sin cancelar — limpia caché declined y deja carrito listo para nuevo checkout. */
  const salirTrasPagoDeclinado = useCallback(async (): Promise<void> => {
    const cid = carritoIdPagoRef.current || backendCartIdRef.current;
    await abandonarPedidoTrasPagoDeclinado(cid);
    resetUiOtroPedidoTrasDeclined();
  }, [resetUiOtroPedidoTrasDeclined]);


  /** Escenario 2: cancelar pedido (válido con pago pendiente o rechazado). */
  const cancelarPedidoActivo = useCallback(async (): Promise<void> => {
    const cid = resolverCarritoIdPedido();
    if (!cid) {
      toast.error('No se encontró el carrito del pedido.');
      return;
    }

    const confirmacion = await Swal({
      title: '¿Cancelar pedido?',
      text: pagoRechazado
        ? 'Se anulará el pedido rechazado, el carrito y la referencia de pago. Se limpiará el caché del intento fallido.'
        : 'Se anulará el carrito, el pedido pendiente y la referencia de pago. Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: themeColor('destructive'),
      cancelButtonColor: themeColor('muted-foreground'),
      confirmButtonText: 'Sí, cancelar pedido',
      cancelButtonText: 'Volver al pago',
    });
    if (!confirmacion.isConfirmed) return;

    setCancelandoPedido(true);
    try {
      await cancelarPedidoCheckout(cid);
      resetUiPedidoCancelado();
      await clearCart();
      toast.success('Pedido cancelado. Se limpió la sesión de pago.');
      navigate('/carrito', { replace: true });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cancelar el pedido');
    } finally {
      setCancelandoPedido(false);
    }
  }, [clearCart, navigate, pagoRechazado, resetUiPedidoCancelado, resolverCarritoIdPedido]);


  const reintentarPagoDeclinado = useCallback(async (): Promise<void> => {
    const cid = resolverCarritoIdPedido();
    await ejecutarSalidaPedidoCheckout(cid, 'reintentar_pago');
    reintentarPago();
  }, [reintentarPago, resolverCarritoIdPedido]);


  useEffect(() => {
    syncCartSessionWithAttribution();
  }, []);


  /**
   * Hidrata carritoId de pago desde caché solo si el backend lo reconoce.
   * Evita GET 404 por ids obsoletos tras cancelar pedido o cambiar de sesión.
   */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('wompi') === 'retorno' || params.get('id') || params.get('transactionId')) {
      setCarritoPagoHidratado(true);
      return undefined;
    }

    let cancelled = false;

    (async () => {
      const persistido = readCarritoIdPagoPersistido();
      const candidato = persistido || backendCartIdRef.current;
      if (!candidato) {
        if (!cancelled) setCarritoPagoHidratado(true);
        return;
      }

      const cart = await carritoService.obtenerPorIdSeguro(candidato);
      if (cancelled) return;

      if (!cart) {
        limpiarSesionCarritoObsoleto();
        setCarritoIdPago(null);
        setCarritoPagoHidratado(true);
        return;
      }

      const id = getCarritoPublicId(cart) || candidato;
      const estado = String(cart.estado || '').toUpperCase();
      const ventaEstado = String(cart.estadoVentaReferencia || '').toUpperCase();

      if (estado === 'COMPLETADO') {
        limpiarSesionCarritoObsoleto();
        setCarritoIdPago(null);
        if (!cancelled) setCarritoPagoHidratado(true);
        return;
      }

      const enFlujoPago =
        estado === 'PENDIENTE_PAGO'
        || (estado === 'ACTIVO' && ventaEstado === 'PENDIENTE');

      if (persistido && enFlujoPago) {
        setCarritoIdPago(id);
      } else if (persistido) {
        limpiarSesionCarritoObsoleto();
        setCarritoIdPago(null);
      }

      if (isCheckoutDeclinadoActivo() && enFlujoPago) {
        if (cart.datosFacturacion) {
          setDatosFacturacionSesion(cart.datosFacturacion as DatosFacturacionInvitado);
        }
        setCarritoIdPago(id);
        setPagoPreparado(true);
        setActiveStep(1);
      }

      if (!cancelled) setCarritoPagoHidratado(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [location.search, mostrarPagoRechazado]);


  const resolverCarritoIdParaCheckout = async (): Promise<string | null> => {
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


  const prepararPago = async (datos: DatosFacturacionInvitado): Promise<boolean> => {
    // No borrar cart_images/cart_colors: la confirmación aún los necesita tras el pago.
    clearCheckoutConfirmacion();
    clearWompiRetornoContext();
    let id = await resolverCarritoIdParaCheckout();
    if (!id) {
      toast.error('No se encontró el carrito.');
      return false;
    }
    const cartPrevio = await carritoService.obtenerPorIdSeguro(id);
    if (!cartPrevio) {
      limpiarSesionCarritoObsoleto();
      toast.error('El carrito del pedido ya no existe. Vuelve al carrito e intenta de nuevo.');
      return false;
    }
    if (String(cartPrevio.estado || '').toUpperCase() === 'CANCELADO') {
      const reabierto = await carritoService.reabrirTrasPagoFallido(id);
      id = getCarritoPublicId(reabierto) || id;
    }
    const carritoActualizado = await carritoService.guardarDatosFacturacion(id, datos);
    const datosPersistidos = carritoActualizado.datosFacturacion || datos;
    const idPago = getCarritoPublicId(carritoActualizado) || id;
    setDatosFacturacionSesion(datosPersistidos);
    setCarritoIdPago(idPago);
    persistCarritoIdPago(idPago);
    setCarritoPagoHidratado(true);
    setPagoPreparado(true);
    return true;
  };


  const continuarConDatosFacturacion = async (datos: DatosFacturacionInvitado): Promise<void> => {
    if (preparandoRef.current) return;
    preparandoRef.current = true;
    try {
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

    } finally { preparandoRef.current = false; }
  };


  const solicitarTerceroParaPago = async (): Promise<void> => {
    if (solicitandoRef.current) return;
    solicitandoRef.current = true;
    try {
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

    } finally { solicitandoRef.current = false; }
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
  ]);


  useEffect(() => {
    if (activeStep === 2 && !pedidoConfirmado) {
      const stored = readCheckoutConfirmacion();
      if (stored) setPedidoConfirmado(stored);
    }
  }, [activeStep, pedidoConfirmado]);


  /** Retorno desde pasarela Wompi (PSE / checkout widget) → confirmación si APPROVED */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlCtx = extraerParamsRetornoWompi(location.search);
    const storedCtx = readWompiRetornoContext();
    const transactionId =
      urlCtx.transactionId
      || params.get('id')
      || params.get('transactionId')
      || params.get('transaction_id')
      || storedCtx.transactionId;
    const reference = urlCtx.reference || params.get('reference') || storedCtx.reference;
    /** Solo retorno real desde pasarela (URL), no el contexto persistido del polling Nequi/tarjeta. */
    const esRetornoWompi =
      params.get('wompi') === 'retorno'
      || Boolean(
        urlCtx.transactionId
        || params.get('id')
        || params.get('transactionId')
        || params.get('transaction_id')
        || params.get('reference'),
      );

    if (!esRetornoWompi) return;
    const txConfirmado = String(pedidoConfirmado?.transactionId || '').trim();
    const txRetorno = String(transactionId || '').trim();
    if (pedidoConfirmado && (!txRetorno || txConfirmado === txRetorno)) {
      navigate(location.pathname, { replace: true });
      return;
    }

    if (transactionId || reference) {
      persistWompiRetornoContext({
        transactionId: String(transactionId || ''),
        reference: String(reference || ''),
      });
    }

    /** Siempre '0': el backend resuelve por transactionId, referencia o x-session-id. */
    const carritoIdRetorno = '0';

    let cancelled = false;

    (async () => {
      try {
        setPreparing(true);
        setCarritoPagoHidratado(true);
        const consulta = await carritoService.consultarEstadoPagoWompi(
          carritoIdRetorno || '0',
          { transactionId: transactionId || undefined, reference: reference || undefined },
        );
        if (cancelled) return;

        persistWompiRetornoContext({
          transactionId: String(consulta.transactionId || transactionId || ''),
          reference: String(consulta.reference || reference || ''),
        });

        const idResuelto = String(consulta.carritoId || carritoIdRetorno || '').trim();
        if (idResuelto) persistCarritoIdPago(idResuelto);

        const estado = wompiStatusToEstadoPago(String(consulta.status || 'PENDING'));
        const monto =
          consulta.amount_in_cents != null
            ? Number(consulta.amount_in_cents) / 100
            : totalFinal;

        if (estado === 'aprobada') {
          if (cancelled) return;
          await finalizarCompraAprobada(idResuelto, {
            estado: 'aprobada',
            carritoId: idResuelto,
            transactionId: String(consulta.transactionId || params.get('id') || ''),
            referenciaPago: String(consulta.reference || ''),
            ventaReferencia: String(consulta.ventaReferencia || ''),
            facturaId: String(consulta.facturaId || ''),
            monto,
            moneda: 'COP',
            email: emailComprador,
            metodoPago: 'pse',
          });
        } else {
          if (idResuelto) setCarritoIdPago(idResuelto);
          setPagoPreparado(true);
          setActiveStep(1);
          if (estado === 'pendiente') {
            toast.info('Pago en verificación. Completa la aprobación en tu banco o Nequi.');
          } else {
            mostrarPagoRechazado(
              typeof consulta.mensajePago === 'string' ? consulta.mensajePago : undefined,
            );
            toast.error('El pago no fue aprobado. Puedes reintentar, iniciar otro pedido o cancelar el actual.');
          }
        }

        navigate(location.pathname, { replace: true });
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'No se pudo verificar el pago';
          toast.error(msg);
          if (transactionId) {
            try {
              const reintento = await carritoService.consultarEstadoPagoWompi('0', {
                transactionId: String(transactionId),
                reference: reference || undefined,
              });
              if (wompiStatusToEstadoPago(String(reintento?.status || '')) === 'aprobada') {
                const idOk = String(reintento.carritoId || '').trim();
                await finalizarCompraAprobada(idOk, {
                  estado: 'aprobada',
                  carritoId: idOk,
                  transactionId: String(reintento.transactionId || transactionId),
                  referenciaPago: String(reintento.reference || ''),
                  ventaReferencia: String(reintento.ventaReferencia || ''),
                  facturaId: String(reintento.facturaId || ''),
                  monto:
                    reintento.amount_in_cents != null
                      ? Number(reintento.amount_in_cents) / 100
                      : totalFinal,
                  moneda: 'COP',
                  email: emailComprador,
                  metodoPago: 'pse',
                });
              }
            } catch {
              /* ya se mostró el error principal */
            }
          }
        }
        navigate(location.pathname, { replace: true });
      } finally {
        if (!cancelled) setPreparing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);


  const confirmarDatosFacturacion = async (datos: DatosFacturacionInvitado): Promise<void> => {
    const datosSeleccionados: DatosFacturacionInvitado = {
      ...datos,
      esTerceroAlterno: facturarATerceroAlterno,
    };
    if (!modalSoloSeleccion) {
      setBillingGuestOpen(false);
      await continuarConDatosFacturacion(datosSeleccionados);
      return;
    }

    setPreparing(true);
    try {
      const carritoId = await resolverCarritoIdParaCheckout();
      if (!carritoId) throw new Error('No se encontró el carrito.');
      const carrito = await carritoService.guardarDatosFacturacion(carritoId, datosSeleccionados);
      setDatosFacturacionSesion(carrito.datosFacturacion || datosSeleccionados);
      setBillingGuestOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tercero.');
    } finally {
      setPreparing(false);
    }
  };

  const retornoPago = extraerParamsRetornoWompi(location.search);

  /** Acciones de navegación y facturación extraídas de los callbacks visuales. */
  const cambiarAperturaFacturacion = (open: boolean): void => {
    setBillingGuestOpen(open);
    if (!open && modalSoloSeleccion && !datosFacturacionSesion?.esTerceroAlterno) {
      setFacturarATerceroAlterno(false);
      setModalSoloSeleccion(false);
    }
  };
  const volverAlCarrito = (): void => {
    void (async () => {
      if (pagoRechazadoRef.current) await salirTrasPagoDeclinado();
      navigate('/carrito');
    })();
  };
  const volverAlPasoAnterior = (): void => {
    if (pagoRechazado) { void salirTrasPagoDeclinado(); return; }
    setActiveStep(0);
  };
  const seguirComprando = (): void => {
    clearCheckoutSessionCompleta();
    navigate('/productos');
  };

  return {
    cambiarAperturaFacturacion, volverAlCarrito, volverAlPasoAnterior, seguirComprando,
    navigate,
    confirmarDatosFacturacion,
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
