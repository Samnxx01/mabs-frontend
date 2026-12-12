import { BrandingConfig } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { DesignFormState, DEFAULT_FORM } from './parametrizacionDisenoTipos';

/** Enlace de navegación del branding (ruta y si está habilitado). */
interface EnlaceNavegacionBranding { path?: unknown; enabled?: unknown }

/** Ajustes de un par de colores claro/oscuro de la paleta. */
interface ColoresPaleta { primary?: unknown; background?: unknown }

/** Ajustes propios de una ruta dentro del branding (solo lo que lee el formulario). */
interface OverridesRutaBranding {
  tokens?: Record<string, string>;
  tipografia?: { fontFamilyBase?: unknown; fontFamilyHeading?: unknown };
  paleta?: { light?: ColoresPaleta; dark?: ColoresPaleta };
  botones?: { radius?: unknown; fontWeight?: unknown };
}

/** Navegación global del branding (solo lo que lee el formulario). */
interface NavegacionBranding {
  login?: EnlaceNavegacionBranding;
  postLogin?: EnlaceNavegacionBranding;
  logout?: EnlaceNavegacionBranding;
  register?: EnlaceNavegacionBranding;
  forgotPassword?: EnlaceNavegacionBranding;
  publicHome?: EnlaceNavegacionBranding;
  allowedPaths?: unknown;
}

/** Fondo de la pantalla de ingreso del branding. */
interface FondoLoginBranding { imageUrl?: unknown; enabled?: unknown }

/**
 * Formulario de diseño que corresponde al branding guardado para una ruta. Es puro: sirve para pintar
 * el formulario y para saber si el usuario tiene cambios sin guardar.
 * @param branding Configuración devuelta por el servidor (null mientras no llega).
 * @param selectedRoute Ruta cuyos ajustes se editan ('*' para todas).
 * @returns Valores del formulario.
 */
export const formularioDeBranding = (branding: BrandingConfig | null, selectedRoute: string): DesignFormState => {
  const routeConfigs = Array.isArray(branding?.widgets?.routes)
    ? (branding?.widgets?.routes as Array<Record<string, unknown>>)
    : [];

  const activeRouteConfig = routeConfigs.find((item) => String(item.route) === selectedRoute);
  const overrides = (activeRouteConfig?.overrides || {}) as OverridesRutaBranding;
  const tokens = (overrides?.tokens || {}) as Record<string, string>;
  const navigation = (branding?.widgets?.navigation || {}) as NavegacionBranding;
  const loginBackground = (branding?.widgets?.loginBackground || {}) as FondoLoginBranding;
  const allowedPaths = Array.isArray(navigation.allowedPaths) ? navigation.allowedPaths : [];

  return {
    fontFamilyBase: String(overrides?.tipografia?.fontFamilyBase || ''),
    fontFamilyHeading: String(overrides?.tipografia?.fontFamilyHeading || ''),
    lightPrimary: String(overrides?.paleta?.light?.primary || ''),
    darkPrimary: String(overrides?.paleta?.dark?.primary || ''),
    lightBackground: String(overrides?.paleta?.light?.background || ''),
    darkBackground: String(overrides?.paleta?.dark?.background || ''),
    buttonRadius: String(overrides?.botones?.radius || ''),
    buttonWeight: String(overrides?.botones?.fontWeight || ''),
    buttonHeight: String(tokens['button-height'] || ''),
    buttonShadow: String(tokens['button-shadow'] || ''),
    cardRadius: String(tokens['card-radius'] || ''),
    cardShadow: String(tokens['card-shadow'] || ''),
    cardBorder: String(tokens['card-border'] || ''),
    inputRadius: String(tokens['input-radius'] || ''),
    inputBorder: String(tokens['input-border'] || ''),
    inputBackground: String(tokens['input-bg'] || ''),
    tokensJson: JSON.stringify(tokens, null, 2),
    loginPath: String(navigation.login?.path || DEFAULT_FORM.loginPath),
    loginEnabled: navigation.login?.enabled !== false,
    postLoginPath: String(navigation.postLogin?.path || DEFAULT_FORM.postLoginPath),
    postLoginEnabled: navigation.postLogin?.enabled !== false,
    logoutPath: String(navigation.logout?.path || DEFAULT_FORM.logoutPath),
    logoutEnabled: navigation.logout?.enabled !== false,
    registerPath: String(navigation.register?.path || DEFAULT_FORM.registerPath),
    registerEnabled: navigation.register?.enabled !== false,
    forgotPasswordPath: String(navigation.forgotPassword?.path || DEFAULT_FORM.forgotPasswordPath),
    forgotPasswordEnabled: navigation.forgotPassword?.enabled !== false,
    publicHomePath: String(navigation.publicHome?.path || DEFAULT_FORM.publicHomePath),
    publicHomeEnabled: navigation.publicHome?.enabled !== false,
    loginBackgroundUrl: normalizeImageRenderUrl(loginBackground.imageUrl),
    loginBackgroundEnabled: loginBackground.enabled !== false,
    allowedPathsJson: JSON.stringify(
      allowedPaths.length > 0 ? allowedPaths : JSON.parse(DEFAULT_FORM.allowedPathsJson),
      null,
      2
    )
  };
};
