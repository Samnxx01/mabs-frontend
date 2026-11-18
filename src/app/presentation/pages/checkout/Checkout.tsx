import { getNavigationHash } from '@/app/router/navegacionPrivada';
import CheckoutDesglosePrecio from '@/app/presentation/components/checkout/CheckoutDesglosePrecio';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { themeColor } from '@/app/utils/themeColors';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Check,
  Truck,
  Loader2,
  CreditCard,
  ArrowLeft,
  UserRound,
  Minus,
  Plus,
} from 'lucide-react';
import type { CartItem } from '@/types/common';
import { useCart } from '../../../providers/CartProvider';
import { useAuth } from '../../../providers/AuthProvider';
import carritoService, { getCarritoPublicId } from '../../../services/carritoService';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import {
  CHECKOUT_PAYMENT_PATH,
  type CheckoutNavigationState,
} from '@/app/services/checkoutNavigation';
import { beginCheckoutLoginFlow } from '@/app/services/checkoutLoginFlowService';
import MembershipStepContent from '@/components/membership/MembershipStepContent';
import { useCartCheckoutPayment } from '@/app/hooks/useCartCheckoutPayment';
import { useCloudflareGate } from '@/app/hooks/useCloudflareGate';
import CloudflareVerificacionModal, { CloudflareEstadoBadge } from '@/app/presentation/components/common/CloudflareVerificacionModal';
import type { ResultadoPago } from '@/app/presentation/pages/membresia/MembershipPayment';
import DatosFacturacionInvitadoModal from '@/app/presentation/components/carrito/DatosFacturacionInvitadoModal';
import type { DatosFacturacionInvitado } from '@/app/presentation/components/carrito/DatosFacturacionInvitadoModal';
import {
  clearCachesTrasCompraAprobada,
  clearCheckoutFacturacionHandoff,
  clearCheckoutSessionCompleta,
  clearCarritoIdPagoPersistido,
  clearDatosFacturacionInvitado,
  clearWompiRetornoContext,
  isCheckoutDeclinadoActivo,
  limpiarSesionCarritoObsoleto,
  persistWompiRetornoContext,
  persistCarritoIdPago,
  readCheckoutFacturacionHandoff,
  readCarritoIdPagoPersistido,
  readWompiRetornoContext,
} from '@/app/utils/checkoutSessionCache';
import { syncCartSessionWithAttribution } from '@/app/utils/cartSessionAttribution';
import { hydrateGeneradorEnlaceVentasAttribution } from '@/app/services/generadorEnlaceVentasFlow';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import terceroService from '@/app/services/terceroService';
import CheckoutConfirmacionDetalle from '@/app/presentation/components/checkout/CheckoutConfirmacionDetalle';
import CheckoutCarritoVacio from '@/app/presentation/components/checkout/CheckoutCarritoVacio';
import {
  clearCheckoutConfirmacion,
  persistCheckoutConfirmacion,
  readCheckoutConfirmacion,
  type CheckoutConfirmacionPedido,
} from '@/app/types/checkoutConfirmacion';
import {
  buildConfirmacionSnapshot,
  enriquecerConfirmacionDesdeBackend,
} from '@/app/utils/checkoutConfirmacionFromBackend';
import { wompiStatusToEstadoPago } from '@/app/utils/wompiPaymentStatus';
import {
  abandonarPedidoTrasPagoDeclinado,
  cancelarPedidoCheckout,
  ejecutarSalidaPedidoCheckout,
} from '@/app/utils/checkoutPedidoSalida';

function extraerParamsRetornoWompi(search: string): {
  transactionId: string;
  reference: string;
} {
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(
    typeof window !== 'undefined' && getNavigationHash().startsWith('#')
      ? getNavigationHash().slice(1)
      : '',
  );
  const pick = (key: string): string =>
    String(params.get(key) || hashParams.get(key) || '').trim();

  return {
    transactionId: pick('id') || pick('transaction_id') || pick('transactionId'),
    /** Solo `reference` de Wompi; `ref` es JWT de atribución referidos/Pipeline B. */
    reference: pick('reference'),
  };
}

const STEPS = ['Revisión del Pedido', 'Pago', 'Confirmación'];

interface StepperProps { activeStep: number }

const CustomStepper = ({ activeStep }: StepperProps): React.ReactElement => (
  <div className="flex justify-between items-center mb-10 relative after:absolute after:inset-x-0 after:top-[18px] after:h-0.5 after:-translate-y-1/2 after:bg-border after:z-0">
    {STEPS.map((label, index) => {
      const isCompleted = index < activeStep;
      const isActive = index === activeStep;
      return (
        <div key={label} className="flex flex-col items-center w-full z-10">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ring-4 ring-background transition-colors
            ${isCompleted || isActive ? 'bg-button text-button-foreground' : 'bg-card text-muted-foreground border border-input'}`}
          >
            {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
          </div>
          <span
            className={`mt-2 text-xs sm:text-sm font-medium text-center px-1 ${
              isActive ? 'text-primary font-semibold' : 'text-foreground'
            }`}
          >
            {label}
          </span>
        </div>
      );
    })}
  </div>
);

type CheckoutLocationState = CheckoutNavigationState;

export default function Checkout(): React.ReactElement {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationState = location.state as CheckoutLocationState | null;
  const { user } = useAuth();
  const {
    cartItems,
    cartSummary,
    totalDescuentoCodigo,
    totalImpuestos,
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

  const retornoPago = extraerParamsRetornoWompi(location.search);
  if (!cargandoCarrito && cartItems.length === 0 && activeStep !== 2 && (carritoCancelado || (activeStep === 0 && !pagoPreparado))
    && !pedidoConfirmado && !retornoPago.transactionId && !retornoPago.reference) {
    return <CheckoutCarritoVacio onVerProductos={() => navigate('/productos')} />;
  }

  return (
    <div className="container min-w-0 max-w-4xl max-h-[100dvh] overflow-y-auto overscroll-y-contain sm:max-h-none sm:overflow-visible mx-auto py-8 px-4">
      <DatosFacturacionInvitadoModal
        open={billingGuestOpen}
        onOpenChange={(open) => {
          setBillingGuestOpen(open);
          if (!open && modalSoloSeleccion && !datosFacturacionSesion?.esTerceroAlterno) {
            setFacturarATerceroAlterno(false);
            setModalSoloSeleccion(false);
          }
        }}
        persistDraft={false}
        initialData={facturarATerceroAlterno ? null : datosTerceroSugeridos}
        onContinue={async (datos) => {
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
        }}
      />

      <h1 className="text-3xl font-bold mb-8 text-center">Finalizar Compra</h1>
      <CustomStepper activeStep={activeStep} />

      <div className="flex justify-center">
        {activeStep === 0 && (
          <Card className="w-full max-w-2xl shadow-xl border">
            <CardContent className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" /> Revisión del Pedido
              </h2>

              <div className="space-y-3 mb-6">
                {cartItems.map((item: CartItem) => (
                  <div
                    key={String(item.id) + (item.color?.pantone || '')}
                    className="rounded-md border border-border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
                      <ImagenDinamica
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-md flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-medium">{item.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>${item.price.toLocaleString('es-CO')} ×</span>
                          <div className="inline-flex items-center rounded-md border border-border">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label="Disminuir cantidad"
                              disabled={item.quantity <= 1 || lineaActualizando !== null || preparing}
                              onClick={() => void cambiarCantidadLinea(item, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="min-w-6 text-center font-medium tabular-nums text-foreground">
                              {lineaActualizando === String(item.backendItemId || item.id)
                                ? <Loader2 className="mx-auto h-3 w-3 animate-spin" />
                                : item.quantity}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label="Aumentar cantidad"
                              disabled={lineaActualizando !== null || preparing}
                              onClick={() => void cambiarCantidadLinea(item, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      <p className="ml-auto whitespace-nowrap font-semibold tabular-nums">
                        ${Number(item.totalConImpuestos ?? item.netSubtotal ?? item.price * item.quantity).toLocaleString('es-CO')}
                      </p>
                    </div>
                    <div className="mt-2 space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
                      {Number(item.grossSubtotal || 0) > Number(item.netSubtotal || 0) && (
                        <div className="flex justify-between">
                          <span>Descuento del producto</span>
                          <span>- ${(Number(item.grossSubtotal) - Number(item.netSubtotal)).toLocaleString('es-CO')}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Base</span>
                        <span>${Number(item.baseImponible ?? item.netSubtotal ?? 0).toLocaleString('es-CO')}</span>
                      </div>
                      {(item.detalleImpuestos ?? []).length > 0 ? item.detalleImpuestos?.map((impuesto) => (
                        <div key={`${item.backendItemId}-${impuesto.codigo}`} className="flex justify-between">
                          <span>{impuesto.nombre || impuesto.codigo} ({Number(impuesto.tarifa || 0).toLocaleString('es-CO')}%)</span>
                          <span>+ ${Number(impuesto.valor || 0).toLocaleString('es-CO')}</span>
                        </div>
                      )) : (
                        <div className="flex justify-between"><span>IVA</span><span>No aplica</span></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="mb-4" />

              <div className="mb-6"><CheckoutDesglosePrecio subtotalSinIvaDirecto={subtotalSinIvaDirecto} ivaIncluido={ivaIncluido} baseGravable={baseGravable} subtotalBruto={subtotalBruto} descuentoProductos={descuentoProductos} totalDescuentoCodigo={totalDescuentoCodigo} detalleImpuestos={detalleImpuestos} totalFinal={totalFinal} /></div>

              <div className="mb-6 rounded-md border border-border bg-muted/30 p-4 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <UserRound className="h-4 w-4" />
                  Tercero para facturación
                </div>
                {datosFacturacion ? (
                  <div className="mt-2 text-muted-foreground">
                    <p className="font-medium text-foreground">{nombreTercero}</p>
                    <p>{datosFacturacion.tipoDocumento} {datosFacturacion.numeroDocumento} · {datosFacturacion.email}</p>
                    <p>{datosFacturacion.direccion}, {datosFacturacion.ciudad}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-muted-foreground">
                    {user
                      ? 'Se usará automáticamente el tercero registrado en tu perfil. Si aún no tienes uno, te pediremos registrarlo al continuar.'
                      : 'Inicia sesión o indica el tercero que figurará en la factura al continuar.'}
                  </p>
                )}
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    size="sm"
                    variant={datosFacturacion?.esTerceroAlterno ? 'default' : 'outline'}
                    disabled={preparing}
                    onClick={seleccionarTerceroAlterno}
                  >
                    Facturar a uno diferente
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="button" variant="outline" className="min-h-12 flex-1 text-destructive"
                  disabled={preparing || cancelandoPedido} onClick={() => void cancelarPedidoActivo()}>
                  {cancelandoPedido ? 'Cancelando...' : 'Cancelar compra'}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 h-12"
                  onClick={() => {
                    void (async () => {
                      if (pagoRechazadoRef.current) {
                        await salirTrasPagoDeclinado();
                      }
                      navigate('/carrito');
                    })();
                  }}
                >
                  Volver al carrito
                </Button>
                <Button
                  className="flex-1 h-12 font-semibold"
                  onClick={() => { void solicitarTerceroParaPago(); }}
                  disabled={preparing || cartItems.length === 0 || lineaActualizando !== null}
                >
                  {preparing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Preparando…
                    </>
                  ) : (
                    'Continuar al pago'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {activeStep === 1 && pagoPreparado && (
          <Card className="w-full max-w-2xl shadow-xl border">
            <CardContent className="p-6 sm:p-8">
              {datosFacturacion && (
                <div className="mb-6 rounded-md border border-border bg-muted/30 p-4 text-sm text-foreground">
                  <p className="font-semibold">Tercero que realiza la compra</p>
                  <p className="mt-1">{nombreTercero}</p>
                  <p className="text-muted-foreground">
                    {datosFacturacion.tipoDocumento} {datosFacturacion.numeroDocumento} · {datosFacturacion.email}
                  </p>
                  <p className="text-muted-foreground">{datosFacturacion.telefono}</p>
                </div>
              )}
              <p className="text-xs uppercase tracking-wide text-primary font-semibold mb-1">
                Paso 2 de 3
              </p>
              <div className="mb-5 flex items-center justify-between rounded-md border border-border bg-muted/30 p-4">
                <span className="text-sm font-medium text-foreground">Total a pagar</span>
                <div className="text-right">
                  <p className="text-xl font-bold text-primary">${totalFinal.toLocaleString('es-CO')}</p>
                  <p className="text-xs text-muted-foreground">COP</p>
                </div>
              </div>
              <details className="mb-5 rounded-md border border-border p-4">
                <summary className="cursor-pointer text-sm font-semibold">Ver desglose del precio</summary>
                <div className="mt-3"><CheckoutDesglosePrecio subtotalSinIvaDirecto={subtotalSinIvaDirecto} ivaIncluido={ivaIncluido} baseGravable={baseGravable} subtotalBruto={subtotalBruto} descuentoProductos={descuentoProductos} totalDescuentoCodigo={totalDescuentoCodigo} detalleImpuestos={detalleImpuestos} totalFinal={totalFinal} /></div>
              </details>
              <MembershipStepContent
                step={2}
                formData={formDataForMembershipUi}
                handleFormChange={handleFormChange}
                MEMBERSHIP_PRICE={totalFinal}
                token=""
                contextoPago="PRODUCTO"
                carritoId={carritoIdPago || backendCartId || undefined}
              />

              {formDataForMembershipUi.paymentInfo.paymentMethod === 'qr'
                && pagoEnviadoAWompi
                && !pagoRechazado && (
                <div className="mt-5 rounded-xl border border-primary/25 bg-background p-5 text-center">
                  <p className="font-semibold text-foreground">Escanea el QR para pagar</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Abre una aplicación compatible, escanea el código y confirma el pago.
                  </p>
                  {qrPago?.image ? (
                    <ImagenDinamica
                      src={qrPago.image.startsWith('data:')
                        ? qrPago.image
                        : `data:image/svg+xml;base64,${qrPago.image}`}
                      alt="Código QR de pago Wompi"
                      className="mx-auto mt-4 h-64 w-64 max-w-full rounded-lg bg-white p-3"
                    />
                  ) : (
                    <div className="mx-auto mt-4 flex h-64 w-64 max-w-full items-center justify-center rounded-lg bg-muted">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    No cierres esta página; confirmaremos el pago automáticamente.
                  </p>
                </div>
              )}
              {pagoRechazado && !paying && (
                <div
                  role="alert"
                  className="mt-4 text-sm rounded-md border border-destructive/40 bg-destructive/10 text-destructive p-4"
                >
                  <p className="font-semibold">Pago rechazado</p>
                  <p className="mt-1 text-destructive/90">
                    {mensajePagoRechazado}
                  </p>
                  <div className="mt-3 flex flex-col sm:flex-row flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="border-destructive/50 text-destructive hover:bg-destructive/10"
                      disabled={cancelandoPedido}
                      onClick={() => void reintentarPagoDeclinado()}
                    >
                      Reintentar pago
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10"
                      disabled={cancelandoPedido}
                      onClick={() => void salirTrasPagoDeclinado()}
                    >
                      Otro pedido
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10"
                      disabled={cancelandoPedido}
                      onClick={() => void cancelarPedidoActivo()}
                    >
                      Cancelar pedido
                    </Button>
                  </div>
                </div>
              )}

              {((monitoreandoPago && pagoEnviadoAWompi) || paying) && !pagoRechazado && (
                <p className="mt-4 text-sm text-muted-foreground rounded-md border border-primary/20 bg-primary/5 p-3">
                  {paying
                    ? formDataForMembershipUi.paymentInfo.paymentMethod === 'pse'
                      ? 'Redirigiendo a la pasarela PSE…'
                      : 'Enviando el pago a Wompi…'
                    : formDataForMembershipUi.paymentInfo.paymentMethod === 'pse'
                      ? 'Completa el pago en tu banco. Al volver, verificaremos el estado.'
                      : formDataForMembershipUi.paymentInfo.paymentMethod === 'card'
                        ? 'Procesando el pago con tarjeta. Al aprobarse, pasarás automáticamente a confirmación.'
                        : 'Esperando confirmación en Nequi. Al aprobar, pasarás automáticamente a confirmación.'}
                </p>
              )}

              {!pagoRechazado
                && monitoreandoPago
                && pagoEnviadoAWompi
                && (formDataForMembershipUi.paymentInfo.paymentMethod === 'nequi'
                  || formDataForMembershipUi.paymentInfo.paymentMethod === 'card'
                  || formDataForMembershipUi.paymentInfo.paymentMethod === 'qr') && (
                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    disabled={paying}
                    onClick={() => void verificarEstadoPagoAhora()}
                  >
                    {formDataForMembershipUi.paymentInfo.paymentMethod === 'card'
                      ? 'Verificar pago con tarjeta'
                      : 'Ya aprobé en Nequi'}
                  </Button>
                </div>
              )}

              {!pagoRechazado
                && formDataForMembershipUi.paymentInfo.paymentMethod === 'pse'
                && !monitoreandoPago
                && !paying && (
                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    disabled={paying}
                    onClick={() => void verificarEstadoPagoAhora()}
                  >
                    Verificar pago PSE
                  </Button>
                </div>
              )}

              <CloudflareEstadoBadge captcha={captcha} />
              <CloudflareVerificacionModal
                open={cloudflareGate.abierto}
                onOpenChange={cloudflareGate.onOpenChange}
                captcha={captcha}
                contexto="el pago de tu pedido"
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between mt-8 pt-4 border-t">
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (pagoRechazado) {
                      void salirTrasPagoDeclinado();
                      return;
                    }
                    setActiveStep(0);
                  }}
                  disabled={paying || cancelandoPedido}
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Anterior
                </Button>
                <Button
                  className="font-semibold min-w-[160px]"
                  onClick={cloudflareGate.solicitar}
                  disabled={paying || cancelandoPedido || (monitoreandoPago && pagoEnviadoAWompi && !pagoRechazado)}
                >
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Procesando…
                    </>
                  ) : pagoRechazado ? (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" /> Reintentar pago
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" /> Pagar pedido
                    </>
                  )}
                </Button>
              </div>

              {!pagoRechazado && (
                <div className="mt-4 flex justify-center">
                  <Button
                    type="button"
                    variant="link"
                    className="text-destructive hover:text-destructive/90 text-sm"
                    disabled={paying || cancelandoPedido}
                    onClick={() => void cancelarPedidoActivo()}
                  >
                    {cancelandoPedido ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-2 animate-spin" /> Cancelando pedido…
                      </>
                    ) : (
                      'Cancelar pedido'
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeStep === 2 && pedidoConfirmado && (
          <Card className="w-full max-w-2xl shadow-xl border">
            <CardContent className="p-6 sm:p-10 flex justify-center">
              <CheckoutConfirmacionDetalle
                pedido={pedidoConfirmado}
                onSeguirComprando={() => {
                  clearCheckoutSessionCompleta();
                  navigate('/productos');
                }}
              />
            </CardContent>
          </Card>
        )}

        {activeStep === 2 && !pedidoConfirmado && (
          <Card className="w-full max-w-2xl shadow-xl border p-8 text-center text-muted-foreground">
            No hay datos del pedido. Si completaste un pago, revisa tu correo o contacta soporte.
            <Button className="mt-4" variant="outline" onClick={() => navigate('/productos')}>
              Ir a productos
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
