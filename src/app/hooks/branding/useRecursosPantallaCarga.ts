import { useEffect, useState } from 'react';
import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import { obtenerBrandingPublico } from '@/app/services/brandingWidget';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { getAuthToken } from '@/app/services/sesionService';

/** Sin sesión, o en rutas públicas, la pantalla de carga se anuncia como vista pública. */
const isPublicPath = (): boolean => {
  if (typeof window === 'undefined') return true;
  const pathname = window.location.pathname.toLowerCase();
  return !getAuthToken() || pathname.startsWith('/public/') || pathname === '/' || pathname.includes('/registro') || pathname.includes('/login');
};

/** Fondo y logo corporativos de la pantalla de carga. */
export function useRecursosPantallaCarga() {
  const [backgroundUrl, setBackgroundUrl] = useState<string>('');
  const fondoListo = useImagenPrecargada(backgroundUrl);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoFetchDone, setLogoFetchDone] = useState(false);
  const [logoImageError, setLogoImageError] = useState(false);
  const [publicMode] = useState<boolean>(() => isPublicPath());

  useEffect(() => {
    const cargarRecursos = async (): Promise<void> => {
      try {
        const tieneTokenSesion =
          typeof window !== 'undefined' && Boolean(String(getAuthToken() || '').trim());

        const [brandingResult, logoBox] = await Promise.allSettled([
          obtenerBrandingPublico(),
          fetchSplashLogo(tieneTokenSesion),
        ]);

        if (brandingResult.status === 'fulfilled') {
          const branding = brandingResult.value;
          const loadingBackground = branding?.widgets?.loadingBackground;
          const nextBackgroundUrl = normalizeImageRenderUrl(loadingBackground?.imageUrl);
          setBackgroundUrl(loadingBackground?.enabled !== false ? nextBackgroundUrl : '');
        } else {
          setBackgroundUrl('');
        }

        if (logoBox.status === 'fulfilled' && logoBox.value) {
          setLogoUrl(resolveSplashLogoUrl(logoBox.value.logo));
        } else {
          setLogoUrl(null);
        }
      } finally {
        setLogoFetchDone(true);
      }
    };

    void cargarRecursos();
  }, []);

  return {
    backgroundUrl,
    fondoListo,
    logoUrl,
    logoVisible: Boolean(logoFetchDone && logoUrl && !logoImageError),
    marcarLogoFallido: () => setLogoImageError(true),
    publicMode,
  };
}
