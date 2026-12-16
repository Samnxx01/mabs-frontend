import { obtenerConfiguracionPublica } from '@/app/services/configuracionPublicaService';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useTurnstile, type TurnstileGate } from '@/app/hooks/useTurnstile';
import { axiosClient } from '@/app/services/api';
import { tokenizarTarjetaWompi } from '@/app/services/wompiTokenizacionService';
import type { ResultadoPago } from '@/app/types/resultadoPago';
import { getPrivateHomeRoute } from '@/app/services/routeService';
import { getAuthToken, TOKEN_CENTINELA } from '@/app/services/sesionService';
import { persistMembershipPaymentReturn } from '@/app/utils/membershipPaymentReturn';

interface PersonalInfo {
  email: string;
  phoneNumber?: string;
  fullName?: string;
}

interface PaymentInfo {
  paymentMethod: 'nequi' | 'card' | 'pse' | 'qr' | '';
  nequiPhone?: string;
  cardType?: 'credit' | 'debit';
  cardNumber?: string;
  cardName?: string;
  expiryDate?: string;
  cvv?: string;
  installments?: number;
  phoneNumber?: string;
  fullName?: string;
  pseUserType?: '0' | '1' | '';
  pseLegalIdType?: 'CC' | 'CE' | 'NIT' | '';
  pseLegalId?: string;
  pseFinancialInstitution?: string;
}

interface MembershipPaymentFormData {
  personalInfo: PersonalInfo;
  paymentInfo: PaymentInfo;
  [step: string]: any;
}

interface Step {
  title: string;
  description?: string;
  [key: string]: any;
}

type NavigateFunction = (path: string) => void;
type PurchaseMembershipFunction = (token: string, email: string, authToken: string) => Promise<void>;

interface UseMembershipPaymentFormParams {
  initialFormData: MembershipPaymentFormData;
  steps: Step[];
  purchaseMembership: PurchaseMembershipFunction;
  navigate: NavigateFunction;
  token: string;
  membresiaPlanId?: string | null;
  membresiaOrigenId?: string | null;
  cotizacionRenovacion?: string | null;
  compraConSesion?: boolean;
  correoSesion?: string;
  resolveGuestSessionId?: () => string;
  /** Callback que recibe el resultado del pago para mostrar el modal */
  onPagoTerminado?: (resultado: ResultadoPago) => void;
}

type HandleFormChange = (step: string, field: string, value: any) => void;

interface UseMembershipPaymentFormReturn {
  activeStep: number;
  setActiveStep: (step: number) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  formData: MembershipPaymentFormData;
  handleFormChange: HandleFormChange;
  validateStep: (step: number) => boolean;
  handlePayment: () => Promise<void>;
  handleNext: () => void;
  handleBack: () => void;
  qrPago: { id: string | null; image: string; externalIdentifier: string | null } | null;
  /** Verificación Cloudflare Turnstile del pago: `widget` se muestra en el último paso; `ready` habilita pagar. */
  captcha: TurnstileGate;
}

// Mapea status de Wompi → EstadoTx del modal
function wompiStatusToEstado(status: string): 'aprobada' | 'pendiente' | 'rechazada' {
  const s = status?.toUpperCase();
  if (s === 'APPROVED') return 'aprobada';
  if (s === 'PENDING') return 'pendiente';
  return 'rechazada';
}

/**
 * Capas y carga: sin peticiones al montar. Al pagar: tokeniza la tarjeta (wompiTokenizacionService) y envia
 * POST /api/membresia/seguridad/crear/{crearmembresia|mi-membresia}/{token} con el cliente HTTP directamente (sin service). El frontend no consume la ruta de creacion de pago de /api/wompi.
 */
export function useMembershipPaymentForm({
  initialFormData,
  steps,
  purchaseMembership: _purchaseMembership,
  navigate,
  token,
  membresiaPlanId = null,
  membresiaOrigenId = null,
  cotizacionRenovacion = null,
  compraConSesion: sesionDisponible = false,
  correoSesion = '',
  resolveGuestSessionId,
  onPagoTerminado,
}: UseMembershipPaymentFormParams): UseMembershipPaymentFormReturn {
  const captcha = useTurnstile('membership-payment');
  const [activeStep, setActiveStep] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [formDataGuardado, setFormData] = useState<MembershipPaymentFormData>(initialFormData);
  const correoEditado = useRef(false);
  const formData = formDataGuardado;
  const compraConSesion = sesionDisponible && Boolean(correoSesion.trim())
    && formData.personalInfo.email.trim().toLowerCase() === correoSesion.trim().toLowerCase();
  useEffect(() => {
    if (!sesionDisponible || !correoSesion || correoEditado.current) return;
    setFormData(prev => ({ ...prev, personalInfo: { ...prev.personalInfo, email: correoSesion } }));
  }, [sesionDisponible, correoSesion]);
  const [qrPago, setQrPago] = useState<{ id: string | null; image: string; externalIdentifier: string | null } | null>(null);

  const handleFormChange: HandleFormChange = (step, field, value) => {
    if (step === 'personalInfo' && field === 'email') correoEditado.current = true;
    setFormData(prev => ({
      ...prev,
      [step]: { ...prev[step], [field]: value },
    }));
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 0: {
        const { email } = formData.personalInfo;
        return email.trim() !== '' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
      }
      case 1:
        return true;
      case 2: {
        const {
          paymentMethod, nequiPhone, cardType, cardNumber, cardName,
          expiryDate, cvv, installments, pseUserType, pseLegalIdType,
          pseLegalId, pseFinancialInstitution,
        } = formData.paymentInfo;
        if (!paymentMethod) return false;
        if (paymentMethod === 'nequi') return !!nequiPhone && /^3\d{9}$/.test(nequiPhone);
        if (paymentMethod === 'card') {
          const ok = !!cardNumber && !!cardName && !!expiryDate && !!cvv;
          if (!cardType) return false;
          return cardType === 'credit' ? ok && !!installments && installments > 0 : ok;
        }
        if (paymentMethod === 'qr') return true;
        if (paymentMethod === 'pse') {
          return !!pseUserType && !!pseLegalIdType &&
            !!pseLegalId?.trim() && !!pseFinancialInstitution?.trim();
        }
        return false;
      }
      default:
        return true;
    }
  };

  const getValidationErrorMessage = (step: number): string => {
    switch (step) {
      case 0: {
        const { email } = formData.personalInfo;
        if (!email.trim()) return 'Por favor ingresa tu correo electrónico';
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return 'Por favor ingresa un correo electrónico válido';
        return 'Por favor completa la información de usuario';
      }
      case 2: {
        const { paymentMethod, nequiPhone, cardType, installments, phoneNumber, fullName } = formData.paymentInfo;
        if (!paymentMethod) return 'Por favor selecciona un método de pago';
        if (paymentMethod === 'nequi') {
          if (!nequiPhone) return 'Por favor ingresa tu número de teléfono Nequi';
          if (!/^3\d{9}$/.test(nequiPhone)) return 'Ingresa un número colombiano válido (empieza con 3, 10 dígitos)';
        }
        if (paymentMethod === 'card') {
          if (!cardType) return 'Selecciona si la tarjeta es crédito o débito';
          if (cardType === 'credit' && (!installments || installments <= 0)) return 'Selecciona el número de cuotas';
          return 'Por favor completa todos los datos de la tarjeta';
        }
        if (paymentMethod === 'qr') return 'Revisa el metodo de pago QR.';
        if (paymentMethod === 'pse') {
          if (!phoneNumber) return 'Por favor ingresa tu número de teléfono';
          if (!/^3\d{9}$/.test(phoneNumber)) return 'Ingresa un número colombiano válido (empieza con 3, 10 dígitos)';
          if (!fullName?.trim()) return 'Por favor ingresa tu nombre completo';
          return 'Por favor completa todos los datos de PSE';
        }
        return 'Por favor completa la información de pago';
      }
      default:
        return 'Por favor completa todos los campos requeridos';
    }
  };

  const handlePayment = async (): Promise<void> => {
    if (compraConSesion && (!correoSesion || !getAuthToken())) {
      toast.error('Tu sesión no está disponible. Inicia sesión para comprar tu membresía.');
      return;
    }
    if (!validateStep(activeStep)) {
      toast.error(getValidationErrorMessage(activeStep));
      return;
    }
    if (!token?.trim()) {
      toast.error('No se encontró el token de referido. Verifica el enlace de invitación.');
      return;
    }
    const planId = String(membresiaPlanId || '').trim();
    if (!planId) {
      toast.error('No hay un plan de membresía disponible. Recarga la página o contacta soporte.');
      return;
    }

    if (!captcha.ready) {
      toast.error('Completa la verificación de seguridad antes de pagar.');
      return;
    }

    setLoading(true);
    try {
      let paymentData: any = {
        emailInvitado: formData.personalInfo.email,
      };

      // Nequi
      if (formData.paymentInfo.paymentMethod === 'nequi') {
        paymentData.payment_flow = 'API';
        paymentData.payment_method_type = 'NEQUI';
        paymentData.payment_method = {
          type: 'NEQUI',
          phone_number: formData.paymentInfo.nequiPhone,
        };

        // PSE
      } else if (formData.paymentInfo.paymentMethod === 'qr') {
        paymentData.payment_flow = 'API';
        paymentData.payment_method_type = 'BANCOLOMBIA_QR';
        paymentData.payment_method = {
          type: 'BANCOLOMBIA_QR',
          payment_description: `Membresía ${planId}`.slice(0, 64),
        };
      } else if (formData.paymentInfo.paymentMethod === 'pse') {
        paymentData.payment_flow = 'CHECKOUT';
        paymentData.payment_method_type = 'PSE';
        paymentData.payment_method = {
          type: 'PSE',
          user_type: parseInt(formData.paymentInfo.pseUserType || '0'),
          user_legal_id_type: formData.paymentInfo.pseLegalIdType,
          user_legal_id: formData.paymentInfo.pseLegalId,
          financial_institution_code: formData.paymentInfo.pseFinancialInstitution,
          payment_description: `Membresía Premium - Ref: ${token.substring(0, 16)}`,
        };
        paymentData.customer_data = {
          phone_number: formData.paymentInfo.phoneNumber,
          full_name: formData.paymentInfo.fullName,
        };

        // Tarjeta
      } else if (formData.paymentInfo.paymentMethod === 'card') {
        const { wompiPublicKey } = await obtenerConfiguracionPublica();
        if (!wompiPublicKey) throw new Error('Clave pública de Wompi no configurada');

        const [expMonth, expYear] = formData.paymentInfo.expiryDate?.split('/') || ['', ''];
        if (!expMonth || !expYear) throw new Error('Fecha de expiración inválida');

        const tokenizeResponse = await tokenizarTarjetaWompi(
          {
            number: formData.paymentInfo.cardNumber?.replace(/\s/g, ''),
            cvc: formData.paymentInfo.cvv,
            exp_month: expMonth,
            exp_year: expYear,
            card_holder: formData.paymentInfo.cardName,
          },
          wompiPublicKey,
        );

        if (tokenizeResponse.status < 200 || tokenizeResponse.status >= 300) {
          const errData = tokenizeResponse.data ?? {};
          throw new Error(errData.error?.reason || errData.error || 'Error al procesar la tarjeta');
        }

        const tokenData = tokenizeResponse.data;
        if (!tokenData.data?.id) throw new Error('No se pudo obtener el token de la tarjeta');

        const installmentsToSend = formData.paymentInfo.cardType === 'debit'
          ? 1
          : (formData.paymentInfo.installments || 1);

        paymentData.payment_flow = 'API';
        paymentData.payment_method_type = 'CARD';
        paymentData.payment_method = {
          type: 'CARD',
          installments: installmentsToSend,
          token: tokenData.data.id,
        };
      }

      // Llamada al backend
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
      const guestSessionId = resolveGuestSessionId?.()?.trim()
        || sessionStorage.getItem('mabs_guest_session_id')?.trim()
        || '';

      const paymentHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        referidos: token,
      };
      if (!compraConSesion) {
        // El pago invitado se autentica con la invitación. Una cookie vieja del
        // mismo dominio no debe convertirlo en un intento de sesión privada.
        paymentHeaders['x-sin-sesion'] = '1';
      }
      if (compraConSesion) {
        const sesionToken = getAuthToken();
        if (!sesionToken) throw new Error('Tu sesión expiró. Inicia sesión para completar la compra.');
        if (sesionToken !== TOKEN_CENTINELA) {
          paymentHeaders.metasploit = sesionToken;
          paymentHeaders.Authorization = `Bearer ${sesionToken}`;
        } else {
          // La cookie solo se resuelve si no hay Authorization; el referido viaja en su cabecera propia.
          delete paymentHeaders.Authorization;
        }
      }
      if (guestSessionId) {
        paymentHeaders['x-guest-session-id'] = guestSessionId;
      }

      const response = await axiosClient.post(
        `${API_BASE_URL}/membresia/seguridad/crear/${compraConSesion ? 'mi-membresia' : 'crearmembresia'}/${token}`,
        {
          ...paymentData,
          turnstileToken: captcha.token,
          membresiaId: planId,
          ...(membresiaOrigenId ? { membresiaOrigenId, cotizacionRenovacion } : {}),
          ...(guestSessionId ? { guestSessionId } : {}),
        },
        {
          headers: paymentHeaders,
          validateStatus: () => true,
        }
      );

      const responseOk = response.status >= 200 && response.status < 300;
      const data = response.data;
      console.log('Respuesta del servidor:', data);

      if (!responseOk || data.success === false) {
        throw new Error(data.msg || data.message || `Error ${response.status}`);
      }
      persistMembershipPaymentReturn({
        token, email: formData.personalInfo.email, metodoPago: formData.paymentInfo.paymentMethod, compraConSesion,
        reference: String(data?.transaccion?.reference || data?.data?.reference || data?.referencia || data?.reference || ''),
      });

      // PSE: redirigir al portal del banco (Wompi maneja el retorno)
      // El botón "Regresar al comercio" de Wompi usa el redirect_url
      // configurado en el backend → llega a /login con params
      if (formData.paymentInfo.paymentMethod === 'pse') {
        const checkoutUrl = data?.wompiCheckoutUrl ?? data?.data?.wompiCheckoutUrl;
        if (checkoutUrl) {
          toast.success('Redirigiendo al portal de pago PSE...');
          window.location.href = checkoutUrl;
          return;
        }
      }

      const qrRespuesta = data?.qr ?? data?.data?.qr ?? null;
      const qrImage = String(qrRespuesta?.image || '').trim();
      if (formData.paymentInfo.paymentMethod === 'qr' && qrImage) {
        setQrPago({
          id: String(qrRespuesta?.id || '').trim() || null,
          image: qrImage,
          externalIdentifier: String(qrRespuesta?.externalIdentifier || '').trim() || null,
        });
      }
      // Nequi / Tarjeta: leer estado final y abrir modal
      const wompiStatus: string =
        data?.transaccion?.status ??
        data?.data?.transaccion?.status ??
        data?.data?.status ??
        data?.status ??
        'PENDING';

      const referencia: string =
        data?.transaccion?.reference ??
        data?.data?.reference ??
        data?.referencia ??
        data?.reference ??
        '';

      const montoRaw: number =
        data?.transaccion?.amount_in_cents ??
        data?.data?.amount_in_cents ??
        data?.monto ??
        0;

      const moneda: string =
        data?.transaccion?.currency ??
        data?.data?.currency ??
        'COP';

      const estado = wompiStatusToEstado(wompiStatus);

      // Abrir modal con el voucher — si no hay callback, fallback a navigate
      if (onPagoTerminado) {
        onPagoTerminado({
          tiemposPagoWompi: data?.tiemposPagoWompi,
          estado,
          referencia,
          monto: montoRaw > 0 ? montoRaw / 100 : undefined, // centavos → COP
          moneda,
          esRenovacion: data?.esRenovacion === true,
          email: formData.personalInfo.email,
          transactionId: data?.transactionId ?? data?.data?.transactionId,
          metodoPago: formData.paymentInfo.paymentMethod,
          qr: qrImage
            ? {
              id: String(qrRespuesta?.id || '').trim() || null,
              image: qrImage,
              externalIdentifier: String(qrRespuesta?.externalIdentifier || '').trim() || null,
            }
            : undefined,
        });
      } else {
        // Fallback por si el hook se usa sin el modal
        const privateHome = await getPrivateHomeRoute();
        navigate(privateHome || '/public/render/home');
      }

    } catch (error: any) {
      console.error('Error en el pago:', error);
      toast.error(error.message || 'Error al procesar el pago. Intenta nuevamente.');
    } finally {
      // El token de Turnstile es de un solo uso: cualquier reintento exige una verificación nueva.
      captcha.reset();
      setLoading(false);
    }
  };

  const handleNext = (): void => {
    if (!validateStep(activeStep)) {
      toast.error(getValidationErrorMessage(activeStep));
      return;
    }
    if (activeStep >= 1 && !token?.trim()) {
      toast.error('Necesitas un enlace de referido válido para continuar con el pago.');
      return;
    }
    if (activeStep < steps.length - 1) {
      setActiveStep(prev => prev + 1);
    }
  };

  const handleBack = (): void => {
    setActiveStep(prev => prev - 1);
  };

  return {
    activeStep, setActiveStep,
    loading, setLoading,
    formData, handleFormChange,
    validateStep, handlePayment,
    handleNext, handleBack,
    qrPago,
    captcha,
  };
}
