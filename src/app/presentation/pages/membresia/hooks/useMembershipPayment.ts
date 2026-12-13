import { useState, useEffect, useRef, useCallback } from 'react';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useMembership } from '../../../../providers/MembershipProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { membershipRequestHeaders } from '@/app/utils/membershipRequestHeaders';
import { readMembershipPaymentReturn } from '@/app/utils/membershipPaymentReturn';
import { obtenerBeneficiosMembresiaPago, type BeneficioMembresiaPago } from '@/app/services/brandingWidget';
import { resolvePublicAttributionContext, getAttributionLinkCodeFromSearch, capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { isReferidoTokenComplete, resolveReferidoToken } from '@/app/utils/referidoTokenUtils';
import { type MembresiaPlanUi, normalizeMembresiaPlanFromApi, pickPlanesCheckout, resolveMembershipGuestSessionId, type MembresiaPlanApi } from '@/app/utils/membershipPlanUtils';
import { useMembershipPaymentForm } from '@/app/hooks/useMembershipPaymentForm';
import { useCloudflareGate } from '@/app/hooks/useCloudflareGate';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { invalidateAttributionAttempt } from '@/app/services/attributionInvalidation';
import { consultarEstadoPagoMembresia, postMembresiaSeguridadCancelarEnlacePago, getSeguridadListarParametrizacionMembresiaReferido } from '@/app/services/membresia/membershipPaymentService';
import { normalizeMembershipPriceFromApiLegacy, steps } from './membershipPaymentTipos';
import type { ResultadoPago } from '@/app/types/pagos/resultadoPago';
import type { PaymentData } from '@/app/services/membershipService';


/** Mapea el status de Wompi al estado que muestra la pantalla de pago. */
const wompiStatusToEstado = (status: string): 'aprobada' | 'pendiente' | 'rechazada' => {
  const s = status?.toUpperCase();
  if (s === 'APPROVED') return 'aprobada';
  if (s === 'PENDING') return 'pendiente';
  return 'rechazada';
};

/** Mensaje de error si el token de invitación falta o está incompleto; `null` si es utilizable. */
const mensajeTokenInvalido = (token: string | undefined): string | null => {
  const normalizedToken = token?.trim() || '';
  if (!normalizedToken) return 'El enlace de inscripción no contiene un token de invitación.';
  if (!isReferidoTokenComplete(normalizedToken)) return 'El token del enlace de inscripción está incompleto o no tiene un formato válido.';
  return null;
};

/**
 * Estado, efectos y acciones de MembershipPayment. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useMembershipPayment() {
  const navigate = useNavigate();

  const location = useLocation();

  const { token: tokenFromPath } = useParams<{ token?: string }>();

  const [searchParams] = useSearchParams();

  const [retornoPago] = useState(() => readMembershipPaymentReturn(location.search));

  const { user, loading: cargandoSesion } = useAuth();

  // La sesión de compra queda marcada aunque luego se cierre la sesión; se ajusta durante el render al verla por primera vez.
  const [sesionCompraIniciada, setSesionCompraIniciada] = useState(searchParams.get('compra') === 'cuenta' || retornoPago?.compraConSesion === true);

  if (user && !sesionCompraIniciada) setSesionCompraIniciada(true);

  const compraConSesion = sesionCompraIniciada || Boolean(user);

  const correoSesion = String(user?.correo || '').trim();

  const { purchaseMembership: originalPurchaseMembership } = useMembership();


  const attributionCtx = resolvePublicAttributionContext(
    searchParams.toString() ? `?${searchParams.toString()}` : '',
  );

  const token = retornoPago?.token || resolveReferidoToken(attributionCtx.ref, tokenFromPath);

  const linkCodeInUrl = getAttributionLinkCodeFromSearch(location.search);

  const [shortLinkState, setShortLinkState] = useState<'idle' | 'waiting' | 'error'>(
    linkCodeInUrl && !token ? 'waiting' : 'idle',
  );


  const flowReferidos = searchParams.get('flow') === 'referidos'
    || searchParams.get('redirectTo') === 'referidos'
    || sessionStorage.getItem('mabs_referidos_flow') === '1';


  // Estado inicial del enlace corto al cambiar sus entradas: se ajusta durante el render (no en el efecto de abajo).
  useAjustarAlCambiar([linkCodeInUrl, location.search, tokenFromPath, token], () => {
    if (!linkCodeInUrl) {
      setShortLinkState('idle');
      return;
    }
    const currentToken = resolveReferidoToken(
      resolvePublicAttributionContext(location.search).ref,
      tokenFromPath,
    );
    setShortLinkState(currentToken && isReferidoTokenComplete(currentToken) ? 'idle' : 'waiting');
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!linkCodeInUrl) return;

    const currentToken = resolveReferidoToken(
      resolvePublicAttributionContext(location.search).ref,
      tokenFromPath,
    );
    if (currentToken && isReferidoTokenComplete(currentToken)) return;

    const timeout = window.setTimeout(() => setShortLinkState('error'), 15000);
    const poll = window.setInterval(() => {
      const stillHasCode = getAttributionLinkCodeFromSearch(getNavigationSearch());
      const nextToken = resolveReferidoToken(
        resolvePublicAttributionContext(getNavigationSearch()).ref,
        tokenFromPath,
      );
      if (nextToken && isReferidoTokenComplete(nextToken)) {
        setShortLinkState('idle');
        window.clearInterval(poll);
        window.clearTimeout(timeout);
        return;
      }
      if (!stillHasCode) {
        window.clearInterval(poll);
        window.clearTimeout(timeout);
        if (nextToken && isReferidoTokenComplete(nextToken)) {
          setShortLinkState('idle');
        } else {
          setShortLinkState('error');
        }
      }
    }, 200);

    return () => {
      window.clearInterval(poll);
      window.clearTimeout(timeout);
    };
  }, [linkCodeInUrl, location.search, tokenFromPath, token]);


  // Con el token ya completo el enlace corto deja de esperar (ajuste durante el render, no en un efecto).
  if (token && isReferidoTokenComplete(token) && shortLinkState !== 'idle') setShortLinkState('idle');


  const guestSessionIdFromUrl = searchParams.get('guestSessionId')?.trim() || '';

  const emailReintento = searchParams.get('email')?.trim() || '';

  const isResolvingShortLink = shortLinkState === 'waiting';


  const resolveGuestSessionId = useCallback((): string => {
    if (guestSessionIdFromUrl) return guestSessionIdFromUrl;
    const ctx = resolvePublicAttributionContext(searchParams.toString() ? `?${searchParams.toString()}` : '');
    if (ctx.guestSessionId) return ctx.guestSessionId;
    return resolveMembershipGuestSessionId();
  }, [guestSessionIdFromUrl, searchParams]);


  // Lista de planes con esPrecioDefault: true y plan actualmente seleccionado
  const [planes, setPlanes] = useState<MembresiaPlanUi[]>([]);

  const [planSeleccionado, setPlanSeleccionado] = useState<MembresiaPlanUi | null>(null);

  const [loadingPrice, setLoadingPrice] = useState<boolean>(true);

  const [tokenValidationError, setTokenValidationError] = useState<string | null>(null);

  const tokenAlertShownRef = useRef<string>('');


  // Cancelar el pago desde el enlace: invalida el token en el servidor y descarta el intento en esta pestaña.
  const [cancelDialogAbierto, setCancelDialogAbierto] = useState(false);

  const [cancelando, setCancelando] = useState(false);

  const [pagoCancelado, setPagoCancelado] = useState(false);


  const handleCancelarPago = async (): Promise<void> => {
    setCancelando(true);
    try {
      const headers = membershipRequestHeaders(token, resolveGuestSessionId());
      const guestSessionHeader = resolveGuestSessionId();
      if (guestSessionHeader) headers['x-guest-session-id'] = guestSessionHeader;
      await postMembresiaSeguridadCancelarEnlacePago(headers);
      toast.success('Pago cancelado. Solicita un enlace nuevo para inscribirte.', { toastId: 'membresia-pago-cancelado' });
    } catch (err) {
      const mensaje = err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'No fue posible cancelar el pago.';
      // Si el pago ya se procesó no se descarta nada: el servidor lo rechaza y la pantalla se queda como está.
      if (/ya fue procesado/i.test(mensaje)) {
        toast.error(mensaje, { toastId: 'membresia-pago-cancelar-error' });
        setCancelDialogAbierto(false);
        setCancelando(false);
        return;
      }
      // Enlace reutilizable del patrocinador, ya cancelado o vencido: no se puede invalidar en el servidor, pero el
      // comprador igual abandona el intento en esta pestaña.
      toast.info(mensaje, { toastId: 'membresia-pago-cancelar-info', autoClose: 7000 });
    }
    invalidateAttributionAttempt(location.search);
    setCancelDialogAbierto(false);
    setPagoCancelado(true);
    setCancelando(false);
  };


  // Modal de resultado post-pago
  const [resultado, setResultado] = useState<ResultadoPago | null>(() => retornoPago ? {
    estado: 'pendiente', referencia: retornoPago.reference, email: retornoPago.email, metodoPago: retornoPago.metodoPago,
  } : null);


  // Refresh manual del estado
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [beneficiosPago, setBeneficiosPago] = useState<BeneficioMembresiaPago[]>([]);


  // El pie se vuelve a pedir cuando el admin cambia el branding; si esa recarga falla se conserva el texto.
  const versionBranding = useVersionContenidoPublico('branding-widget');

  useEffect(() => {
    // Texto del pie dinámico (endpoint público, parametrizable vía branding).
    obtenerBeneficiosMembresiaPago()
      .then((data) => setBeneficiosPago(data))
      .catch(() => { if (versionBranding === 0) setBeneficiosPago([]); });
  }, [versionBranding]);


  // Estado para polling mejorado del pago pendiente
  const [pollingActive, setPollingActive] = useState(Boolean(retornoPago));

  const [pollCount, setPollCount] = useState(0);

  const maxPolls = 60; // Máximo 60 consultas (10 minutos con intervalo progresivo)

  const basePollInterval = 5000; // 5 segundos inicial

  const maxPollInterval = 30000; // 30 segundos máximo


  // Función para calcular intervalo progresivo (backoff exponencial)
  const getPollInterval = (count: number): number => {
    const interval = basePollInterval * Math.pow(1.2, Math.floor(count / 5));
    return Math.min(interval, maxPollInterval);
  };


  // Sin pago pendiente (o con los intentos agotados) el sondeo se apaga durante el render; el registro y el
  // aviso de tiempo agotado van en el efecto, una sola vez por cada paso de activo a detenido.
  const [sondeoDetenido, setSondeoDetenido] = useState<{ intentos: number } | null>(null);
  if (pollingActive && (!resultado || resultado.estado !== 'pendiente' || pollCount >= maxPolls)) {
    setPollingActive(false);
    setSondeoDetenido({ intentos: pollCount });
  }
  useEffect(() => {
    if (!sondeoDetenido) return;
    console.log('Polling detenido:', { pollCount: sondeoDetenido.intentos, maxPolls });
    if (sondeoDetenido.intentos >= maxPolls) {
      toast.info('La verificación está tardando más de lo esperado. Te notificaremos por correo cuando se complete.');
    }
  }, [sondeoDetenido]);


  // Polling mejorado para pagos pendientes
  useEffect(() => {
    if (!resultado || resultado.estado !== 'pendiente' || !pollingActive || pollCount >= maxPolls) return;

    const interval = getPollInterval(pollCount);
    console.log(`Próxima consulta en ${interval/1000}s (intento ${pollCount + 1}/${maxPolls})`);

    const pollTimer = setTimeout(async () => {
      try {
        console.log(`Consultando estado del pago (intento ${pollCount + 1}/${maxPolls})...`);

        // Consultar el estado actual del pago usando la referencia
        const response = await consultarEstadoPagoMembresia(
          resultado.referencia,
          membershipRequestHeaders(token || '', resolveGuestSessionId()),
        );

        if (response.status === 401 || response.status === 403) {
          setPollingActive(false);
          toast.error(response.data?.msg || 'No se pudo autorizar la consulta del pago.');
          return;
        }

        if (response.status >= 200 && response.status < 300) {
          const data = response.data;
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
        console.error('Error en polling:', error);
        setPollCount(prev => prev + 1);
      }
    }, interval);

    return () => clearTimeout(pollTimer);
  // resolveGuestSessionId se omite a propósito: si cambia la URL con un sondeo en curso no debe reiniciarse el temporizador.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado, pollingActive, pollCount, maxPolls, token]);


  useEffect(() => {
    capturePublicAttributionFromSearch(location.search);
    const guestSessionId = resolveGuestSessionId();
    if (guestSessionId) {
      sessionStorage.setItem('mabs_guest_session_id', guestSessionId);
    }
    if (flowReferidos) {
      sessionStorage.setItem('mabs_referidos_flow', '1');
    }
  }, [guestSessionIdFromUrl, flowReferidos, searchParams, location.search, resolveGuestSessionId]);


  // Precios activos: requiere token de referido (checkout) o sesión (admin)
  // Estado previo a cada consulta de planes (token inválido, o indicador de carga encendido): se ajusta durante el render.
  useAjustarAlCambiar([token, isResolvingShortLink, guestSessionIdFromUrl, searchParams, resolveGuestSessionId], () => {
    if (isResolvingShortLink) return;
    const message = mensajeTokenInvalido(token);
    if (message) {
      setLoadingPrice(false);
      setPlanes([]);
      setPlanSeleccionado(null);
      setTokenValidationError(message);
      return;
    }
    setLoadingPrice(true);
    setTokenValidationError(null);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (isResolvingShortLink) return;

    const message = mensajeTokenInvalido(token);
    if (message) {
      if (tokenAlertShownRef.current !== message) {
        tokenAlertShownRef.current = message;
        toast.error(message, { toastId: 'membresia-token-invalido', autoClose: 7000 });
      }
      return;
    }

    let cancelled = false;

    // Con promesas (los setState quedan dentro de callbacks); el indicador de carga ya se encendió en el ajuste de arriba.
    const guestSessionHeader = resolveGuestSessionId();
    const headers = membershipRequestHeaders(token, guestSessionHeader);
    if (guestSessionHeader) {
      headers['x-guest-session-id'] = guestSessionHeader;
    }
    getSeguridadListarParametrizacionMembresiaReferido(token, searchParams, headers)
      .then((json) => {
        const rawList: MembresiaPlanApi[] = Array.isArray(json?.data) ? json.data : [];
        const normalizados = rawList
          .map((row) => normalizeMembresiaPlanFromApi(row))
          .filter((row): row is MembresiaPlanUi => Boolean(row));
        const lista = pickPlanesCheckout(normalizados);

        if (cancelled) return;
        setPlanes(lista);
        setPlanSeleccionado(lista[0] ?? null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const backendMessage = err instanceof Error
            ? err.message.replace(/^\[\d+\]\s*/, '')
            : 'No fue posible validar el enlace de inscripción.';
          const message = backendMessage || 'El enlace de inscripción no es válido o ya venció.';
          setPlanes([]);
          setPlanSeleccionado(null);
          setTokenValidationError(message);
          if (tokenAlertShownRef.current !== message) {
            tokenAlertShownRef.current = message;
            toast.error(message, { toastId: 'membresia-token-backend', autoClose: 7000 });
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPrice(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, isResolvingShortLink, guestSessionIdFromUrl, searchParams, resolveGuestSessionId]);


  const purchaseMembershipWrapper = async (
    userToken: string, email: string, authToken: string
  ): Promise<void> => {
    // El flujo legado envía solo correo y token de autenticación; el contrato tipado `PaymentData` aún no se adoptó aquí.
    const paymentData = { email, authToken } as unknown as PaymentData;
    await originalPurchaseMembership(paymentData, userToken);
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
    } catch {
      toast.error('No se pudo consultar el estado del pago.');
    } finally {
      setIsRefreshing(false);
    }
  };


  const handlePagoTerminado = (res: ResultadoPago) => {
    setResultado(res);
    setPollCount(0); // Resetear contador

    // Activar polling si el pago está pendiente
    if (res.estado === 'pendiente' && res.referencia) {
      console.log('Activando polling para pago pendiente:', res.referencia);
      setPollingActive(true);
    }
  };


  const {
    activeStep, loading, formData,
    handleFormChange, handleNext, handleBack, handlePayment, qrPago, captcha,
  } = useMembershipPaymentForm({
    initialFormData: {
      personalInfo: { email: emailReintento },
      paymentInfo: {
        paymentMethod: '',
        cardType: undefined,
        nequiPhone: '',
        cardNumber: '',
        cardName: '',
        expiryDate: '',
        cvv: '',
        installments: 1,
        phoneNumber: '',
        fullName: '',
        pseUserType: '',
        pseLegalIdType: '',
        pseLegalId: '',
        pseFinancialInstitution: '',
      },
    },
    steps,
    purchaseMembership: purchaseMembershipWrapper,
    navigate,
    token: token || '',
    membresiaPlanId: planSeleccionado?.id ?? null,
    membresiaOrigenId: planSeleccionado?.membresiaOrigenId ?? null,
    cotizacionRenovacion: planSeleccionado?.cotizacionRenovacion ?? null,
    compraConSesion,
    correoSesion,
    resolveGuestSessionId,
    onPagoTerminado: handlePagoTerminado,
  });

  const cloudflareGate = useCloudflareGate(captcha, handlePayment);


  useEffect(() => {
    if (compraConSesion) return;
    const email = planSeleccionado?.correoRenovacion;
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return;
    if (formData.personalInfo.email !== email) {
      handleFormChange('personalInfo', 'email', email);
    }
  }, [compraConSesion, planSeleccionado?.correoRenovacion, searchParams, formData.personalInfo.email, handleFormChange]);


  const isLastStep = activeStep === steps.length - 1;


  // Helper para el select de membresías
  const handleSelectPlan = (id: string) => {
    const plan = planes.find((p) => p.id === id) ?? null;
    setPlanSeleccionado(plan);
  };

  return {
    navigate,
    compraConSesion,
    correoSesion,
    token,
    isResolvingShortLink,
    handleCancelarPago,
    handleRefresh,
    cloudflareGate,
    isLastStep,
    handleSelectPlan,
    shortLinkState,
    planes,
    planSeleccionado,
    loadingPrice,
    tokenValidationError,
    cancelDialogAbierto,
    setCancelDialogAbierto,
    cancelando,
    pagoCancelado,
    resultado,
    setResultado,
    isRefreshing,
    beneficiosPago,
    setPollingActive,
    cargandoSesion,
    activeStep,
    loading,
    formData,
    handleFormChange,
    handleNext,
    handleBack,
    qrPago,
    captcha,
  };
}
