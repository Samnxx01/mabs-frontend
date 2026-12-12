import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import carritoService, { getCarritoPublicId } from '@/app/services/carritoService';
import { syncCartSessionWithAttribution } from '@/app/utils/cartSessionAttribution';
import { isCheckoutDeclinadoActivo, limpiarSesionCarritoObsoleto, readCarritoIdPagoPersistido } from '@/app/utils/checkoutSessionCache';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

interface Parametros {
  search: string;
  mostrarPagoRechazado: (mensaje?: string) => void;
  backendCartIdRef: MutableRefObject<string | null>;
  setCarritoPagoHidratado: Dispatch<SetStateAction<boolean>>;
  setCarritoIdPago: Dispatch<SetStateAction<string | null>>;
  setDatosFacturacionSesion: Dispatch<SetStateAction<DatosFacturacionInvitado | null>>;
  setPagoPreparado: Dispatch<SetStateAction<boolean>>;
  setActiveStep: Dispatch<SetStateAction<number>>;
}

/**
 * Recupera, al entrar al checkout, el carrito que estaba en pago (si el backend aún lo reconoce).
 * @param parametros Query de la URL, referencia del carrito y actualizadores del checkout.
 */
export function useHidratacionPagoCheckout({
  search,
  mostrarPagoRechazado,
  backendCartIdRef,
  setCarritoPagoHidratado,
  setCarritoIdPago,
  setDatosFacturacionSesion,
  setPagoPreparado,
  setActiveStep,
}: Parametros): void {
  useEffect(() => {
    syncCartSessionWithAttribution();
  }, []);


  /**
   * Hidrata carritoId de pago desde caché solo si el backend lo reconoce.
   * Evita GET 404 por ids obsoletos tras cancelar pedido o cambiar de sesión.
   */
  useEffect(() => {
    const params = new URLSearchParams(search);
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
  }, [
    search,
    mostrarPagoRechazado,
    backendCartIdRef,
    setCarritoPagoHidratado,
    setCarritoIdPago,
    setDatosFacturacionSesion,
    setPagoPreparado,
    setActiveStep,
  ]);
}
