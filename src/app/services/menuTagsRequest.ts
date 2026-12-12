import { apiFetch } from './api';
import { getAuthToken } from '@/app/services/sesionService';

const TTL_MS = 300_000;
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();

/** Codifica el menuTipo en base64url para que no viaje en claro en la URL (el backend lo decodifica; es ofuscación, no cifrado). */
export const ofuscarMenuTipo =(menuTipo: string): string => {
  const bytes = new TextEncoder().encode(menuTipo);
  let binario = '';
  bytes.forEach((byte) => { binario += String.fromCharCode(byte); });
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Deduplica resoluciones de menú entre LayoutRoutes, Navbar y AdminNavbar. */
// Se mantiene any en el retorno: lo consumen Navbar, LayoutRoutes y AdminNavbar con distintas formas de menú.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const fetchResolvedMenuTags = (menuTipo = 'USER_DROPDOWN'): Promise<any> => {
  const normalized = String(menuTipo || 'USER_DROPDOWN').trim().toUpperCase();
  const sessionKey = `${normalized}|${String(getAuthToken() || '')}`;
  const now = Date.now();
  const cached = cache.get(sessionKey);
  if (cached && now - cached.at < TTL_MS) return cached.promise;

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';
  const promise = apiFetch(
    `${apiBaseUrl}/seguridad/rutas/menu-tags/resolver/actual?menuTipo=${ofuscarMenuTipo(normalized)}`,
    { method: 'GET', useAuth: true, logoutOn401: false },
  ).catch((error) => {
    if (cache.get(sessionKey)?.promise === promise) cache.delete(sessionKey);
    throw error;
  });

  cache.set(sessionKey, { at: now, promise });
  return promise;
};

export const invalidateResolvedMenuTagsCache = (): void => cache.clear();
