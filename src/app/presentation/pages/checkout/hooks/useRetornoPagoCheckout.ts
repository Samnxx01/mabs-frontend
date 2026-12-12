import { useEffect, type Dispatch, type SetStateAction } from 'react';
import type { Location, NavigateFunction } from 'react-router-dom';
import { toast } from 'react-toastify';
import carritoService from '@/app/services/carritoService';
import { persistCarritoIdPago, persistWompiRetornoContext, readWompiRetornoContext } from '@/app/utils/checkoutSessionCache';
import { readCheckoutConfirmacion, type CheckoutConfirmacionPedido } from '@/app/types/checkoutConfirmacion';
import { wompiStatusToEstadoPago } from '@/app/utils/wompiPaymentStatus';
import type { ResultadoPago } from '@/app/types/pagos/resultadoPago';
import { extraerParamsRetornoWompi } from './checkoutTipos';

interface Parametros {
  location: Location;
  navigate: NavigateFunction;
  activeStep: number;
  pedidoConfirmado: CheckoutConfirmacionPedido | null;
  totalFinal: number;
  emailComprador: string;
  finalizarCompraAprobada: (carritoIdConfirmacion: string, resultado: ResultadoPago) => Promise<void>;
  mostrarPagoRechazado: (mensaje?: string) => void;
  setPedidoConfirmado: Dispatch<SetStateAction<CheckoutConfirmacionPedido | null>>;
  setPreparing: Dispatch<SetStateAction<boolean>>;
  setCarritoPagoHidratado: Dispatch<SetStateAction<boolean>>;
  setCarritoIdPago: Dispatch<SetStateAction<string | null>>;
  setPagoPreparado: Dispatch<SetStateAction<boolean>>;
  setActiveStep: Dispatch<SetStateAction<number>>;
}

/**
 * Restaura la confirmación guardada y atiende el regreso desde la pasarela Wompi.
 * @param parametros Estado del checkout y acción que cierra una compra aprobada.
 */
export function useRetornoPagoCheckout({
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
}: Parametros): void {
  useEffect(() => {
    if (activeStep === 2 && !pedidoConfirmado) {
      const stored = readCheckoutConfirmacion();
      if (stored) setPedidoConfirmado(stored);
    }
  }, [activeStep, pedidoConfirmado, setPedidoConfirmado]);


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
}
