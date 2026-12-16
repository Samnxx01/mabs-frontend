import { useState, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-toastify';
import { actualizarPlazoWompi, plazoWompiAgotado, intervaloPlazoWompi, type PlazoWompi } from '@/app/utils/wompiMonitoreo';
import { membershipRequestHeaders } from '@/app/utils/membershipRequestHeaders';
import { consultarEstadoPagoMembresia } from '@/app/services/membresia/membershipPaymentService';
import { normalizeMembershipPriceFromApiLegacy } from '@/app/config/publicas/membershipPayment';
import type { ResultadoPago } from '@/app/types/resultadoPago';

type SeguimientoPago = {
  resultado: ResultadoPago | null;
  setResultado: Dispatch<SetStateAction<ResultadoPago | null>>;
  token: string;
  resolveGuestSessionId: () => string;
  inicialActivo: boolean;
};

/** Consulta y refresca pagos pendientes; la seleccion del plan y el formulario pertenecen al checkout. */
export function useMembresiaPagoSeguimiento({ resultado, setResultado, token, resolveGuestSessionId, inicialActivo }: SeguimientoPago) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Estado para polling mejorado del pago pendiente
  const [pollingActive, setPollingActive] = useState(inicialActivo);

  const [pollCount, setPollCount] = useState(0);

  const plazoWompiRef = useRef<PlazoWompi>({ inicio: null, duracion: null });
  const maxPolls = 60; // Máximo 60 consultas (10 minutos con intervalo progresivo)

  const basePollInterval = 5000; // 5 segundos inicial

  const maxPollInterval = 30000; // 30 segundos máximo


  // Función para calcular intervalo progresivo (backoff exponencial)
  const getPollInterval = (count: number): number => {
    const interval = basePollInterval * Math.pow(1.2, Math.floor(count / 5));
    return Math.min(interval, maxPollInterval);
  };


  // Polling mejorado para pagos pendientes
  useEffect(() => {
    if (!resultado || resultado.estado !== 'pendiente' || !pollingActive || plazoWompiAgotado(plazoWompiRef.current, pollCount, maxPolls)) {
      if (pollingActive) {
        setPollingActive(false);
        console.log('Polling detenido:', { pollCount, maxPolls });
        // Si se detuvo por timeout, mostrar mensaje
        if (plazoWompiAgotado(plazoWompiRef.current, pollCount, maxPolls)) {
          toast.info('La verificación está tardando más de lo esperado. Te notificaremos por correo cuando se complete.');
        }
      }
      return;
    }

    const interval = intervaloPlazoWompi(plazoWompiRef.current, getPollInterval(pollCount));
    console.log(`Próxima consulta en ${interval/1000}s (intento ${pollCount + 1}/${maxPolls})`);

    let vigente = true;
    const pollTimer = setTimeout(async () => {
      if (plazoWompiAgotado(plazoWompiRef.current, pollCount, maxPolls)) {
        setPollingActive(false);
        toast.info('Terminó la espera automática. Puedes verificar el pago manualmente.');
        return;
      }
      try {
        console.log(`Consultando estado del pago (intento ${pollCount + 1}/${maxPolls})...`);

        // Consultar el estado actual del pago usando la referencia
        const response = await consultarEstadoPagoMembresia(
          resultado.referencia,
          membershipRequestHeaders(token || '', resolveGuestSessionId()),
        );

        if (!vigente) return;
        if (response.status === 401 || response.status === 403) {
          setPollingActive(false);
          toast.error(response.data?.msg || 'No se pudo autorizar la consulta del pago.');
          return;
        }

        if (response.status >= 200 && response.status < 300) {
          const data = response.data;
          actualizarPlazoWompi(plazoWompiRef.current, data.tiemposPagoWompi);
          console.log('Estado actual del pago:', data);

          const nuevoEstado = wompiStatusToEstado(data.status || data.estado || 'PENDING');
          const montoNormalizado = normalizeMembershipPriceFromApiLegacy(data.monto) ?? 0;
        if (data.qr?.image) {
          setResultado(prev => prev ? {
            ...prev,
            transactionId: data.transactionId || prev.transactionId,
            qr: {
              id: data.qr.id || null,
              image: data.qr.image,
              externalIdentifier: data.qr.externalIdentifier || null,
            },
          } : null);
        }

        if (nuevoEstado !== 'pendiente') {
            // Estado cambió, actualizar el modal
            console.log('Estado cambió de pendiente a:', nuevoEstado);
            setResultado(prev => prev ? {
              ...prev,
              estado: nuevoEstado,
              monto: montoNormalizado > 0 ? montoNormalizado : prev.monto,
              moneda: data.moneda || prev.moneda,
              email: data.email || prev.email,
            } : null);
            setPollingActive(false);

            if (nuevoEstado === 'aprobada') {
              toast.success('¡Pago confirmado! Tu membresía ha sido activada.');
            } else {
              toast.error('El pago fue rechazado. Por favor, intenta nuevamente.');
            }
          } else {
            // Aún pendiente, continuar polling
            setPollCount(prev => prev + 1);
          }
        } else {
          console.warn('Error al consultar estado del pago:', response.status);
          setPollCount(prev => prev + 1);
        }
      } catch (error) {
        if (!vigente) return;
        console.error('Error en polling:', error);
        setPollCount(prev => prev + 1);
      }
    }, interval);

    return () => { vigente = false; clearTimeout(pollTimer); };
  }, [resultado, pollingActive, pollCount, maxPolls, token]);


  // Función helper para mapear status de Wompi
  const wompiStatusToEstado = (status: string): 'aprobada' | 'pendiente' | 'rechazada' => {
    const s = status?.toUpperCase();
    if (s === 'APPROVED') return 'aprobada';
    if (s === 'PENDING') return 'pendiente';
    return 'rechazada';
  };


  const handleRefresh = async () => {
    if (!resultado?.referencia || isRefreshing) return;
    setIsRefreshing(true);
    try {
      const response = await consultarEstadoPagoMembresia(
        resultado.referencia,
        membershipRequestHeaders(token || '', resolveGuestSessionId()),
      );
      if (response.status >= 200 && response.status < 300) {
        const data = response.data;
        const nuevoEstado = wompiStatusToEstado(data.status || data.estado || 'PENDING');
        const montoNormalizado = normalizeMembershipPriceFromApiLegacy(data.monto) ?? 0;
        if (data.qr?.image) {
          setResultado(prev => prev ? {
            ...prev,
            transactionId: data.transactionId || prev.transactionId,
            qr: {
              id: data.qr.id || null,
              image: data.qr.image,
              externalIdentifier: data.qr.externalIdentifier || null,
            },
          } : null);
        }

        if (nuevoEstado !== 'pendiente') {
          setResultado(prev => prev ? {
            ...prev,
            estado: nuevoEstado,
            monto: montoNormalizado > 0 ? montoNormalizado : prev.monto,
            moneda: data.moneda || prev.moneda,
            email: data.email || prev.email,
          } : null);
          setPollingActive(false);
          if (nuevoEstado === 'aprobada') {
            toast.success('¡Pago confirmado! Tu membresía ha sido activada.');
          } else {
            toast.error('El pago fue rechazado. Por favor, intenta nuevamente.');
          }
        } else {
          toast.info('El pago aún está siendo procesado.');
        }
      }
    } catch (error) {
      toast.error('No se pudo consultar el estado del pago.');
    } finally {
      setIsRefreshing(false);
    }
  };


  const handlePagoTerminado = (res: ResultadoPago) => {
    plazoWompiRef.current = { inicio: null, duracion: null };
    actualizarPlazoWompi(plazoWompiRef.current, res.tiemposPagoWompi);
    setResultado(res);
    setPollCount(0); // Resetear contador

    // Activar polling si el pago está pendiente
    if (res.estado === 'pendiente' && res.referencia) {
      console.log('Activando polling para pago pendiente:', res.referencia);
      setPollingActive(true);
    }
  };


  return { isRefreshing, handleRefresh, handlePagoTerminado, setPollingActive };
}
