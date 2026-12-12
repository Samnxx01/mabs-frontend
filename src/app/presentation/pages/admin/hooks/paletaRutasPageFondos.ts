import { normalizeConfiguredHomeImageUrl, type BrandingConfig } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';

/** Valores editables de la sección de fondos, tal como los usa el formulario. */
export interface FondosParametrizados {
  loginBackgroundUrl: string;
  loginBackgroundEnabled: boolean;
  loadingBackgroundUrl: string;
  loadingBackgroundEnabled: boolean;
  loadingTextos: { title: string; publicMessage: string; privateMessage: string };
  homeImageUrl: string;
  homeImageEnabled: boolean;
}

/**
 * Traduce el branding guardado a los valores del formulario de fondos.
 * @param branding Configuración devuelta por el servidor.
 * @returns Valores iniciales de cada campo.
 */
export const fondosDeBranding = (branding: BrandingConfig | null): FondosParametrizados => {
  const loginBackground = branding?.widgets?.loginBackground;
  const loadingBackground = branding?.widgets?.loadingBackground;
  const homeImage = branding?.widgets?.homeImage;
  const homeImageUrl = normalizeConfiguredHomeImageUrl(homeImage?.imageUrl);

  return {
    loginBackgroundUrl: normalizeImageRenderUrl(loginBackground?.imageUrl),
    loginBackgroundEnabled: loginBackground?.enabled !== false,
    loadingBackgroundUrl: normalizeImageRenderUrl(loadingBackground?.imageUrl),
    loadingBackgroundEnabled: loadingBackground?.enabled !== false,
    loadingTextos: {
      title: loadingBackground?.title || '',
      publicMessage: loadingBackground?.publicMessage || '',
      privateMessage: loadingBackground?.privateMessage || '',
    },
    homeImageUrl,
    homeImageEnabled: homeImage?.enabled !== false && Boolean(homeImageUrl),
  };
};
