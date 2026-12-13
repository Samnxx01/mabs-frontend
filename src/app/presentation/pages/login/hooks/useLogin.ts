import { useEffect, useState } from 'react';
import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { useTurnstile } from '@/app/hooks/useTurnstile';
import { type LoginCredentials } from '@/app/services/authService';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { useAuth } from '../../../../providers/AuthProvider';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { obtenerBrandingPublico } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { getAdminHomeRoute } from '@/app/services/routeService';
import { getGovernedPostLoginPath, isGovernedPathConfigured } from '@/app/services/governedNavigation';
import { clearSavedLoginCredentials, persistSavedLoginCredentials, readSavedLoginCredentials } from '@/app/services/savedLoginCredentialsService';
import { consumeCheckoutLoginFlow } from '@/app/services/checkoutLoginFlowService';
import { LoginFormData, LoginResponse, LoginError, EMPTY_FIELDS_MESSAGE, CREDENTIAL_ERROR_MESSAGE, loginSchema } from './loginTipos';

/**
 * Estado, efectos y acciones de Login. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useLogin() {
  const captcha = useTurnstile('login');

  const navigate = useNavigate();

  const { login } = useAuth();


  // --- ESTADO DE CONTROL DE LA UI ---
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);


  // Estado para el Dialog (Errores críticos de API)
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  const [dialogMessage, setDialogMessage] = useState<string>('');

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);

  const fondoListo = useImagenPrecargada(backgroundUrl);

  // Nace marcado si hay credenciales guardadas; el efecto de abajo rellena el formulario con ellas.
  const [rememberCredentials, setRememberCredentials] = useState<boolean>(() => Boolean(readSavedLoginCredentials()));

  const [showPassword, setShowPassword] = useState<boolean>(false);


  // 1. Inicializar useForm
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      correo: '',
      password: '',
    }
  });


  useEffect(() => {
    const savedCredentials = readSavedLoginCredentials();
    if (!savedCredentials) return;

    form.reset({
      correo: savedCredentials.correo,
      password: '',
    });
  }, [form]);


  // El admin puede cambiar logo o fondo mientras la pantalla está abierta: se vuelven a pedir sin tocar el formulario.
  const versionLogo = useVersionContenidoPublico('logos-corporativos');
  const versionBranding = useVersionContenidoPublico('branding-widget');
  const versionFondo = useVersionContenidoPublico('imagen-fondo');


  useEffect(() => {
    const fetchPublicLogo = async (): Promise<void> => {
      try {
        const logoRes = await fetchSplashLogo(false);
        const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
        // Sin respuesta se conserva lo visible; con respuesta, un logo retirado también desaparece.
        if (logoRes) setLogoUrl(nextLogoUrl);
      } catch (error) {
        console.warn('No se pudo cargar el logo publico para login:', error);
        setLogoUrl(null);
      }
    };

    fetchPublicLogo();
  }, [versionLogo]);


  useEffect(() => {
    const fetchLoginBackground = async (): Promise<void> => {
      try {
        const branding = await obtenerBrandingPublico();
        const loginBackground = branding?.widgets?.loginBackground;
        const nextBackgroundUrl = normalizeImageRenderUrl(loginBackground?.imageUrl);

        if (loginBackground?.enabled !== false && nextBackgroundUrl) {
          setBackgroundUrl(nextBackgroundUrl);
        } else if (branding) {
          setBackgroundUrl(null);
        }
      } catch (error) {
        console.warn('No se pudo cargar el fondo publico para login:', error);
        setBackgroundUrl(null);
      }
    };

    fetchLoginBackground();
  }, [versionBranding, versionFondo]);


  // Función para cerrar el diálogo
  const handleCloseDialog = (): void => {
    setDialogOpen(false);
    setDialogMessage('');
  };


  // --- 2. FUNCIÓN PARA VALIDACIÓN FALLIDA (onInvalid) ---
  const onFormInvalid = (): void => {
    setIsSubmitting(false);
    toast.warning(EMPTY_FIELDS_MESSAGE);
  };


  // --- 3. Lógica de envío SÓLO si el formulario es válido (onValidSubmit) ---
  const onValidSubmit = async (data: LoginCredentials): Promise<void> => {
    if (!captcha.ready) { toast.warning('Completa la verificación de seguridad.'); return; }
    setIsSubmitting(true);
    setDialogOpen(false);

    try {
      // Map correo to email for the login service
      const response = await login({ ...('id_token' in data ? data : { correo: data.correo.trim().toLowerCase(), password: data.password }), turnstileToken: captcha.token }) as LoginResponse;
      // En modo cookie el backend no devuelve `token` (la sesión va en una cookie HttpOnly): basta con `usuario`.
      if (response?.usuario) {
        if (!('id_token' in data) && rememberCredentials) {
          persistSavedLoginCredentials(data.correo);
        } else {
          clearSavedLoginCredentials();
        }

        // Verificar si requiere actualización de contraseña
        if (response.requiereActualizacion === true) {
          toast.info(response.msg || 'Debes actualizar tu contraseña');
          setTimeout(() => {
            navigate('/cambiar-contrasena-provisional');
          }, 1000);
          return;
        }

        // Rama exclusiva del flujo de compra. El login normal no entra aquí.
        const checkoutFlow = consumeCheckoutLoginFlow();
        if (checkoutFlow) {
          toast.success('¡Acceso exitoso! Retomando tu compra...');
          navigate(checkoutFlow.returnUrl, {
            replace: true,
            state: {
              ...checkoutFlow.returnState,
              checkoutFlowId: checkoutFlow.flowId,
            },
          });
          return;
        }

        // Éxito: Mostrar Toast y Redirigir
        toast.success('¡Acceso exitoso! Redirigiendo...');

        setTimeout(async () => {
          const governedPath = getGovernedPostLoginPath();
          const governedConfigured = isGovernedPathConfigured('postLogin');
          // El governed path del backend tiene prioridad cuando está explícitamente configurado.
          // Solo se usa getAdminHomeRoute() como fallback cuando no hay config de gobernanza.
          let targetPath: string;
          if (governedConfigured) {
            targetPath = governedPath;
          } else {
            const adminPath = await getAdminHomeRoute();
            targetPath = adminPath ?? governedPath;
          }
          navigate(targetPath);
        }, 1000);
        return;
      } else {
        // Si la respuesta es vacía o inesperada, forzamos un error de credenciales
        throw new Error('401');
      }

    } catch (error) {
      captcha.reset();
      console.error("Error en Login:", error);
      setIsSubmitting(false);

      const err = error as LoginError;
      // 4. Manejo de Errores de API
      const status = String(err.status || err.message || '');
      const isCredentialError = status.includes('401') || status.includes('Unauthorized');

      if (isCredentialError) {
        // Error de Credenciales: Usamos Toast
        toast.error(CREDENTIAL_ERROR_MESSAGE);
        return;

      } else {
        // Error Crítico: Usamos Dialog Minimalista
        const userFriendlyMessage = err.message || 'No se pudo conectar al servidor. Verifica tu conexión a internet o intenta más tarde.';
        setDialogMessage(userFriendlyMessage);
        setDialogOpen(true);
      }
    }
  };

  return {
    captcha,
    fondoListo,
    form,
    handleCloseDialog,
    onFormInvalid,
    onValidSubmit,
    isSubmitting,
    dialogOpen,
    setDialogOpen,
    dialogMessage,
    logoUrl,
    setLogoUrl,
    backgroundUrl,
    rememberCredentials,
    setRememberCredentials,
    showPassword,
    setShowPassword,
  };
}
