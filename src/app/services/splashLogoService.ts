import { apiFetch } from '@/app/services/api';
import { CONTENIDO_PUBLICO_EVENT } from '@/app/realtime/contenidoPublicoRealtime';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import type { LogoDimensiones } from '@/app/utils/logoDimensiones';
import {
  splashLogoMemoryCache as memoryCache,
  splashLogoInflight as inflight,
  invalidateSplashLogoCache,
} from './splashLogoCache';
export { invalidateSplashLogoCache } from './splashLogoCache';

export interface SplashLogoPayload {
  id?: string;
  nombre?: string;
  mimetype?: string;
  size?: number;
  base64?: string;
  dataUrl?: string;
  imageUrl?: string;
  url?: string;
  logoUrl?: string;
  dimensiones?: LogoDimensiones;
}

export interface SplashLogoResponse {
  ok?: boolean;
  logo?: SplashLogoPayload;
}

// El servidor avisa por socket cuando el logo cambia; el TTL solo cubre avisos perdidos.
const CACHE_TTL_MS = 10 * 60_000;
const RECURSO_LOGOS = 'logos-corporativos';
// Mismo nombre que CORPORATE_LOGO_UPDATED_EVENT (CorporateFavicon): que Navbar y favicon se refresquen.
const LOGO_UPDATED_EVENT = 'mabs-corporate-logo-updated';

const resolveMode = (useAuth: boolean): 'auth' | 'anon' => (useAuth ? 'auth' : 'anon');

export const resolveSplashLogoUrl = (logo?: SplashLogoPayload | null): string | null => {
  if (!logo) return null;
  if (typeof logo.dataUrl === 'string' && logo.dataUrl.trim()) return logo.dataUrl.trim();
  if (typeof logo.url === 'string' && logo.url.trim()) return normalizeImageRenderUrl(logo.url);
  if (typeof logo.imageUrl === 'string' && logo.imageUrl.trim())
    return normalizeImageRenderUrl(logo.imageUrl);
  if (typeof logo.logoUrl === 'string' && logo.logoUrl.trim())
    return normalizeImageRenderUrl(logo.logoUrl);
  if (
    typeof logo.base64 === 'string'
    && logo.base64.trim()
    && typeof logo.mimetype === 'string'
    && logo.mimetype.trim()
  ) {
    return `data:${logo.mimetype.trim()};base64,${logo.base64.trim()}`;
  }
  return null;
};

const isValidSplashLogoResponse = (data: SplashLogoResponse | null | undefined): boolean =>
  Boolean(data?.ok && data?.logo && resolveSplashLogoUrl(data.logo));

/** Logo ya consultado y vigente, sin pedir nada: permite pintarlo desde el primer render. */
export const peekSplashLogoUrl = (useAuth = false): string | null => {
  const cached = memoryCache.get(resolveMode(useAuth));
  return cached && Date.now() - cached.at < CACHE_TTL_MS ? resolveSplashLogoUrl(cached.data?.logo) : null;
};

export const fetchSplashLogo = async (
  useAuth = false,
  options: { forceRefresh?: boolean } = {}
): Promise<SplashLogoResponse | null> => {
  const mode = resolveMode(useAuth);
  const forceRefresh = options.forceRefresh === true;

  if (!forceRefresh) {
    const cached = memoryCache.get(mode);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS && isValidSplashLogoResponse(cached.data)) {
      return cached.data;
    }
  }

  const pending = inflight.get(mode);
  if (pending && !forceRefresh) return pending;

  const requestLogo = (withAuth: boolean) =>
    apiFetch('/api/config/parametrizacion/listar/logos/coporativo', {
      method: 'GET',
      useAuth: withAuth,
      logoutOn401: false,
    }).then((response) => (response as SplashLogoResponse | null));

  // Con sesión el backend evalúa herencia por tenant; si el rol no la tiene (403),
  // se cae al logo público global para no dejar la vista sin logo ni ensuciar la consola.
  const promise = (useAuth ? requestLogo(true).catch(() => requestLogo(false)) : requestLogo(false))
    .catch(() => null)
    .finally(() => {
      inflight.delete(mode);
    });

  inflight.set(mode, promise);

  const data = await promise;
  if (isValidSplashLogoResponse(data)) {
    memoryCache.set(mode, { at: Date.now(), data });
  } else {
    memoryCache.delete(mode);
  }
  return data;
};

/** Fuerza petición al logo y devuelve la URL lista para <img src>, o null si no hay logo válido. */
export const loadSplashLogoUrl = async (useAuth = false): Promise<string | null> => {
  const response = await fetchSplashLogo(useAuth, { forceRefresh: true });
  return resolveSplashLogoUrl(response?.logo);
};

if (typeof window !== 'undefined') {
  window.addEventListener(CONTENIDO_PUBLICO_EVENT, (evento: Event) => {
    const recurso = (evento as CustomEvent<{ recurso?: string }>).detail?.recurso;
    if (recurso !== RECURSO_LOGOS) return;
    invalidateSplashLogoCache();
    window.dispatchEvent(new Event(LOGO_UPDATED_EVENT));
  });
}
