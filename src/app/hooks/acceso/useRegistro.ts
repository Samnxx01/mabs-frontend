import { useEffect, useLayoutEffect, useState } from 'react';
import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import { useNavigate, useLocation } from 'react-router-dom';
import { resolverRolRegistro, prepararRegistroSinParametros } from '@/app/utils/registroNavigation';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { registerClient } from "@/app/services/clientService";
import { useTurnstile } from '@/app/hooks/useTurnstile';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { obtenerBrandingPublico } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { getRegistroCorreoDisponible } from '@/app/services/acceso/registroService';
import { RegisterFormData, ClientData, RegisterError, EMPTY_FIELDS_MESSAGE, registerSchema } from "@/app/types/acceso/registroTipos";

/**
 * Estado, efectos y acciones de Registro. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useRegistro() {
  const captcha = useTurnstile('register');

  const navigate = useNavigate();

  const location = useLocation();

  const rolCorporativoRegistro = resolverRolRegistro(location.search, location.state);

  useLayoutEffect(() => {
    if (!location.search) return;
    capturePublicAttributionFromSearch(location.search);
    const limpio = prepararRegistroSinParametros(location.pathname, location.search, location.state);
    navigate({ pathname: limpio.pathname, search: '', hash: location.hash }, { replace: true, state: limpio.state });
  }, [location.pathname, location.search, location.hash, location.state, navigate]);


  // --- ESTADO DE CONTROL DE LA UI ---
  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [checkingEmail, setCheckingEmail] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);

  const fondoListo = useImagenPrecargada(backgroundUrl);


  // Estado para el Dialog (Errores críticos)
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  const [dialogMessage, setDialogMessage] = useState<string>('');


  // Inicializar useForm
  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    }
  });


  useEffect(() => {
    const fetchPublicLogo = async (): Promise<void> => {
      try {
        const logoRes = await fetchSplashLogo(false);
        const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
        setLogoUrl(nextLogoUrl);
      } catch (error) {
        console.warn('No se pudo cargar el logo publico para registro:', error);
        setLogoUrl(null);
      }
    };

    void fetchPublicLogo();
  }, []);


  useEffect(() => {
    const fetchLoginBackground = async (): Promise<void> => {
      try {
        const branding = await obtenerBrandingPublico();
        const loginBackground = branding?.widgets?.loginBackground;
        const nextBackgroundUrl = normalizeImageRenderUrl(loginBackground?.imageUrl);

        if (loginBackground?.enabled !== false && nextBackgroundUrl) {
          setBackgroundUrl(nextBackgroundUrl);
        }
      } catch (error) {
        console.warn('No se pudo cargar el fondo publico para registro (mismo que login):', error);
        setBackgroundUrl(null);
      }
    };

    void fetchLoginBackground();
  }, []);


  const comprobarCorreo = async (): Promise<boolean> => {
    const correo = form.getValues('email').trim().toLowerCase();
    if (!z.string().email().safeParse(correo).success) return false;
    setCheckingEmail(true);
    try {
      const data = await getRegistroCorreoDisponible(correo);
      if (form.getValues('email').trim().toLowerCase() !== correo) return false;
      if (!data.disponible) {
        form.setError('email', { type: 'manual', message: 'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.' });
        return false;
      }
      form.clearErrors('email');
      return true;
    } finally { setCheckingEmail(false); }
  };


  const handleCloseDialog = (): void => {
    setDialogOpen(false);
    setDialogMessage('');
  };


  // --- FUNCIÓN PARA CAMPOS VACÍOS O VALIDACIÓN FALLIDA (onInvalid) ---
  const onFormInvalid = (errors: any): void => {
    setIsSubmitting(false);
    const errorMessage = errors.confirmPassword?.message || EMPTY_FIELDS_MESSAGE;
    toast.error(errorMessage);
  };


  // --- Lógica de envío SÓLO si el formulario es válido (onValidSubmit) ---
  const onValidSubmit = async (data: RegisterFormData): Promise<void> => {
    if (!captcha.ready) { toast.warning('Completa la verificación de seguridad.'); return; }
    setIsSubmitting(true);
    setDialogOpen(false);

    // Prepara los datos para la API
    const clientData: ClientData = {
      email: data.email.trim().toLowerCase(),
      password: data.password,
      rol: rolCorporativoRegistro,
    };

    try {
      if (!(await comprobarCorreo())) { setIsSubmitting(false); return; }
      await registerClient({ ...clientData, turnstileToken: captcha.token });

      // Éxito: Mostrar Toast y Redirigir
      toast.success('¡Registro exitoso! Redirigiendo a Login...');

      setTimeout(() => {
        navigate(getGovernedLoginPath());
      }, 1000);
      return;

    } catch (error) {
      captcha.reset();
      console.error("Error en Registro:", error);
      setIsSubmitting(false);

      const err = error as RegisterError;
      // --- MANEJO DE ERRORES DEL API ---

      // 1. Error de Correo Existente (ej. 409 Conflict)
      const status = err.status || err.response?.status;
      const isConflictError = status === 409 || (err.message && err.message.toLowerCase().includes('correo en uso'));

      if (isConflictError) {
        form.setError('email', { type: 'manual', message: 'Este correo ya está registrado.' });
        toast.error('Este correo ya está registrado. Intenta iniciar sesión.');
        return;

      } else {
        // 2. Error Crítico: Usamos Dialog Minimalista
        const userFriendlyMessage = err.message || 'Error al registrar. Intenta más tarde.';
        setDialogMessage(userFriendlyMessage);
        setDialogOpen(true);
      }
    }
  };

  return {
    captcha,
    fondoListo,
    form,
    comprobarCorreo,
    handleCloseDialog,
    onFormInvalid,
    onValidSubmit,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    checkingEmail,
    isSubmitting,
    logoUrl,
    setLogoUrl,
    backgroundUrl,
    dialogOpen,
    setDialogOpen,
    dialogMessage,
  };
}
