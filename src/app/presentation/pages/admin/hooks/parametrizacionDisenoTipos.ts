import { readCachedPrivateHomeRoute } from '@/app/services/routeService';

/** Tipos, constantes y utilidades de ParametrizacionDiseno, separados del componente y de su hook. */
export interface ParametrizacionDisenoProps {
  initialRoute?: string;
  hideRouteSelector?: boolean;
}


export interface DesignFormState {
  fontFamilyBase: string;
  fontFamilyHeading: string;
  lightPrimary: string;
  darkPrimary: string;
  lightBackground: string;
  darkBackground: string;
  buttonRadius: string;
  buttonWeight: string;
  buttonHeight: string;
  buttonShadow: string;
  cardRadius: string;
  cardShadow: string;
  cardBorder: string;
  inputRadius: string;
  inputBorder: string;
  inputBackground: string;
  tokensJson: string;
  loginPath: string;
  loginEnabled: boolean;
  postLoginPath: string;
  postLoginEnabled: boolean;
  logoutPath: string;
  logoutEnabled: boolean;
  registerPath: string;
  registerEnabled: boolean;
  forgotPasswordPath: string;
  forgotPasswordEnabled: boolean;
  publicHomePath: string;
  publicHomeEnabled: boolean;
  loginBackgroundUrl: string;
  loginBackgroundEnabled: boolean;
  allowedPathsJson: string;
}


export const getDefaultPrivatePath = (): string => readCachedPrivateHomeRoute() || '/public/render/home';


export const DEFAULT_FORM: DesignFormState = {
  fontFamilyBase: '',
  fontFamilyHeading: '',
  lightPrimary: '',
  darkPrimary: '',
  lightBackground: '',
  darkBackground: '',
  buttonRadius: '',
  buttonWeight: '',
  buttonHeight: '',
  buttonShadow: '',
  cardRadius: '',
  cardShadow: '',
  cardBorder: '',
  inputRadius: '',
  inputBorder: '',
  inputBackground: '',
  tokensJson: '{}',
  loginPath: '/public/render/login',
  loginEnabled: true,
  postLoginPath: getDefaultPrivatePath(),
  postLoginEnabled: true,
  logoutPath: getDefaultPrivatePath(),
  logoutEnabled: true,
  registerPath: '/public/render/registro-cliente',
  registerEnabled: true,
  forgotPasswordPath: '/recuperar-contrasena',
  forgotPasswordEnabled: true,
  publicHomePath: '/public/render/home',
  publicHomeEnabled: true,
  loginBackgroundUrl: '',
  loginBackgroundEnabled: true,
  allowedPathsJson: JSON.stringify([
    '/public/render/login',
    '/public/render/view/login',
    getDefaultPrivatePath(),
    '/public/render/registro-cliente',
    '/recuperar-contrasena',
    '/public/render/home'
  ].filter((value, index, array) => value && array.indexOf(value) === index), null, 2)
};


export const parseJsonTokens = (value: string): Record<string, string> => {
  try {
    const parsed = JSON.parse(value || '{}') as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    throw new Error('El JSON de tokens no es válido');
  }
};


export const parseAllowedPaths = (value: string): string[] => {
  try {
    const parsed = JSON.parse(value || '[]');
    if (!Array.isArray(parsed)) {
      throw new Error('La whitelist de rutas debe ser un arreglo JSON');
    }

    return parsed
      .map((item) => String(item || '').trim())
      .filter((item) => item.startsWith('/'));
  } catch {
    throw new Error('El JSON de rutas permitidas no es valido');
  }
};
