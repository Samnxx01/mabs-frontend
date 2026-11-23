// Servicio HTTP de ParametrizacionMenu.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';
import { ofuscarMenuTipo } from '@/app/services/menuTagsRequest';

/**
 * Ejecuta `GET /api/seguridad/roles-globales?tipoAlcance=TENANT_GLOBAL&incluirInactivos=false` (cliente apiFetch).
 * Extraída de `ParametrizacionMenu.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadRolesGlobales = () =>
    apiFetch('/api/seguridad/roles-globales?tipoAlcance=TENANT_GLOBAL&incluirInactivos=false', { method: 'GET' });

/**
 * Ejecuta `GET {import.meta.env.VITE_API_BASE_U…}/seguridad/rutas/menu-tags?menuTipo={'USER_DROPDOWN'}&_t={Date.now()}` (cliente apiFetch).
 * Extraída de `ParametrizacionMenu.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadRutasMenuTags = () =>
    apiFetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api'}/seguridad/rutas/menu-tags?menuTipo=${ofuscarMenuTipo('USER_DROPDOWN')}&_t=${Date.now()}`,
        { method: 'GET', cache: 'no-store' as RequestCache });

/**
 * Ejecuta `POST {import.meta.env.VITE_API_BASE_U…}/seguridad/rutas/menu-tags/sincronizar-contadores` (cliente apiFetch).
 * Extraída de `ParametrizacionMenu.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postSeguridadRutasMenuTagsSincronizarContadores = () =>
    apiFetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api'}/seguridad/rutas/menu-tags/sincronizar-contadores`,
        { method: 'POST' });

/**
 * Ejecuta `GET {import.meta.env.VITE_API_BASE_U…}/seguridad/rutas/formularios/opciones` (cliente apiFetch).
 * Extraída de `ParametrizacionMenu.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadRutasFormulariosOpciones = () =>
    apiFetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api'}/seguridad/rutas/formularios/opciones`, {
          method: 'GET',
        });
