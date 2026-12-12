import { useEffect, useLayoutEffect, useState } from 'react';
import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import { useNavigate, useLocation } from 'react-router-dom';
import { resolverRolRegistro, prepararRegistroSinParametros } from '@/app/utils/registroNavigation';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTurnstile } from '@/app/hooks/useTurnstile';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { obtenerBrandingPublico } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { type RegisterFormData, registerSchema } from '@/app/types/acceso/registro';
import { useRegistroSolicitud } from './useRegistroSolicitud';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { useTerminosRegistro } from './useTerminosRegistro';

/**
 * Estado, efectos y acciones de Registro. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useRegistro() {
  const captcha = useTurnstile('register');
  const terminos = useTerminosRegistro();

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

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);

  const fondoListo = useImagenPrecargada(backgroundUrl);


  // Inicializar useForm
  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    }
  });


  // El admin puede cambiar logo o fondo mientras la pantalla está abierta: se vuelven a pedir sin tocar el formulario.
  const versionLogo = useVersionContenidoPublico('logos-corporativos');
  const versionBranding = useVersionContenidoPublico('branding-widget');
  const versionFondo = useVersionContenidoPublico('imagen-fondo');


  useEffect(() => {
    let vigente = true;
    const fetchPublicLogo = async (): Promise<void> => {
      try {
        const logoRes = await fetchSplashLogo(false);
        const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
        if (vigente) setLogoUrl(nextLogoUrl);
      } catch (error) {
        console.warn('No se pudo cargar el logo publico para registro:', error);
        if (vigente) setLogoUrl(null);
      }
    };

    void fetchPublicLogo();
    return () => { vigente = false; };
  }, [versionLogo]);


  useEffect(() => {
    let vigente = true;
    const fetchLoginBackground = async (): Promise<void> => {
      try {
        const branding = await obtenerBrandingPublico();
        const loginBackground = branding?.widgets?.loginBackground;
        const nextBackgroundUrl = normalizeImageRenderUrl(loginBackground?.imageUrl);

        if (vigente && loginBackground?.enabled !== false && nextBackgroundUrl) {
          setBackgroundUrl(nextBackgroundUrl);
        } else if (vigente && branding) {
          setBackgroundUrl(null);
        }
      } catch (error) {
        console.warn('No se pudo cargar el fondo publico para registro (mismo que login):', error);
        if (vigente) setBackgroundUrl(null);
      }
    };

    void fetchLoginBackground();
    return () => { vigente = false; };
  }, [versionBranding, versionFondo]);


  const solicitud = useRegistroSolicitud({ form, captcha, rol: rolCorporativoRegistro, navigate });

  return {
    ...solicitud,
    terminos,
    // También protege envíos con Enter o invocaciones del handler fuera del botón.
    onValidSubmit: async (data: RegisterFormData) => {
      if (!terminos.documento || !terminos.aceptado || terminos.cargando || terminos.error) return;
      await solicitud.onValidSubmit(data);
    },
    captcha,
    fondoListo,
    form,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    logoUrl,
    setLogoUrl,
    backgroundUrl,
  };
}
