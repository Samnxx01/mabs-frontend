import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { themeColor } from '@/app/utils/themeColors';
import { abandonarPedidoTrasPagoDeclinado, cancelarPedidoCheckout, ejecutarSalidaPedidoCheckout } from '@/app/utils/checkoutPedidoSalida';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

interface Parametros {
  carritoIdPago: string | null;
  backendCartId: string | null;
  pagoRechazado: boolean;
  reintentarPago: () => void;
  resetTrasCancelarPedido: () => void;
  clearCart: () => Promise<void>;
  navigate: NavigateFunction;
  setPagoPreparado: Dispatch<SetStateAction<boolean>>;
  setCarritoIdPago: Dispatch<SetStateAction<string | null>>;
  setActiveStep: Dispatch<SetStateAction<number>>;
  setDatosFacturacionSesion: Dispatch<SetStateAction<DatosFacturacionInvitado | null>>;
}

/**
 * Salidas del pedido en paso de pago: abandonar tras un rechazo, cancelar y reintentar.
 * @param parametros Estado del pago y funciones del checkout que se reinician.
 * @returns Acciones, indicador de cancelación y las referencias vigentes del carrito y del rechazo.
 */
export function useAccionesPedidoCheckout({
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
}: Parametros) {
  const [cancelandoPedido, setCancelandoPedido] = useState(false);

  const pagoRechazadoRef = useRef(pagoRechazado);

  const carritoIdPagoRef = useRef(carritoIdPago);

  const backendCartIdRef = useRef(backendCartId);

  useEffect(() => { pagoRechazadoRef.current = pagoRechazado; }); // refleja la última versión sin escribir el ref durante el render

  useEffect(() => { carritoIdPagoRef.current = carritoIdPago; }); // refleja la última versión sin escribir el ref durante el render

  useEffect(() => { backendCartIdRef.current = backendCartId; }); // refleja la última versión sin escribir el ref durante el render


  const resolverCarritoIdPedido = useCallback(
    (): string | null => carritoIdPago || backendCartId || null,
    [backendCartId, carritoIdPago],
  );


  const resetUiOtroPedidoTrasDeclined = useCallback(() => {
    reintentarPago();
    setPagoPreparado(false);
    setCarritoIdPago(null);
    setActiveStep(0);
  }, [reintentarPago, setPagoPreparado, setCarritoIdPago, setActiveStep]);


  const resetUiPedidoCancelado = useCallback(() => {
    resetTrasCancelarPedido();
    setPagoPreparado(false);
    setCarritoIdPago(null);
    setDatosFacturacionSesion(null);
    setActiveStep(0);
  }, [resetTrasCancelarPedido, setPagoPreparado, setCarritoIdPago, setDatosFacturacionSesion, setActiveStep]);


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

  return {
    cancelandoPedido,
    pagoRechazadoRef,
    backendCartIdRef,
    salirTrasPagoDeclinado,
    cancelarPedidoActivo,
    reintentarPagoDeclinado,
  };
}
