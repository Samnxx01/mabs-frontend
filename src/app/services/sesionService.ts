/**
 * Estado de la sesión del navegador.
 *
 * Dos modos, elegidos con VITE_AUTH_COOKIE:
 *  - cookie (VITE_AUTH_COOKIE=true): el token vive en una cookie HttpOnly que JavaScript no puede leer, así un XSS no
 *    puede robarlo. Aquí solo se guarda una marca (no secreta) de que hay sesión; `getAuthToken()` devuelve el
 *    centinela `cookie`, que el backend interpreta como "usa la cookie".
 *  - clásico: el token se guarda en localStorage como siempre.
 *
 * El resto de la app no debe leer `localStorage.token` directamente: usa estas funciones.
 */

export const AUTH_COOKIE_MODE: boolean = String(import.meta.env.VITE_AUTH_COOKIE ?? '').toLowerCase() === 'true';

export const TOKEN_CENTINELA = 'cookie';
const CLAVE_TOKEN = 'token';
const CLAVE_MARCA_SESION = 'mabs_sesion';
const COOKIE_CSRF = 'mabs_csrf';
const CLAVE_CSRF = 'mabs_csrf_token';

/** Token para enviar al backend: el real (modo clásico), el centinela (modo cookie con sesión) o null. */
export const getAuthToken = (): string | null => {
  try {
    if (AUTH_COOKIE_MODE) return localStorage.getItem(CLAVE_MARCA_SESION) === '1' ? TOKEN_CENTINELA : null;
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
};

export const haySesion = (): boolean => Boolean(String(getAuthToken() || '').trim());

/** Registra la sesión recién abierta. En modo cookie el token real nunca pasa por JavaScript. */
export const guardarSesion = (token?: string | null): void => {
  try {
    if (AUTH_COOKIE_MODE) {
      localStorage.setItem(CLAVE_MARCA_SESION, '1');
      localStorage.removeItem(CLAVE_TOKEN);
      return;
    }
    if (token) localStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    /* almacenamiento no disponible */
  }
};

export const limpiarSesion = (): void => {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_MARCA_SESION);
    sessionStorage.removeItem(CLAVE_CSRF);
  } catch {
    /* almacenamiento no disponible */
  }
};

/** Guarda el token CSRF que el backend entrega en la cabecera de la respuesta (frontend y API en sitios distintos). */
export const guardarCsrfToken = (token?: string | null): void => {
  const valor = String(token || '').trim();
  if (!valor) return;
  try {
    sessionStorage.setItem(CLAVE_CSRF, valor);
  } catch {
    /* almacenamiento no disponible */
  }
};

/**
 * Token CSRF para el doble envío en peticiones que modifican datos. Primero la cookie (mismo sitio); si la página no
 * puede leerla porque la API está en otro sitio, el valor que el backend entregó por cabecera.
 */
export const getCsrfToken = (): string => {
  if (typeof document !== 'undefined') {
    const par = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE_CSRF}=`));
    if (par) return decodeURIComponent(par.slice(COOKIE_CSRF.length + 1));
  }
  try {
    return sessionStorage.getItem(CLAVE_CSRF) || '';
  } catch {
    return '';
  }
};
