// Servicio HTTP de PublicidadPanel.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch, apiFetchPublic } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (LIST_URL)` (cliente apiFetch).
 * Extraída de `PublicidadPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param LIST_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (LIST_URL: string) =>
    apiFetch(LIST_URL, { method: 'GET' });

/**
 * Ejecuta `GET {API_BASE_URL}/seguridad/rutas/listarRutas/public` (endpoint público, sin sesión).
 * Extraída de `PublicidadPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadRutasListarRutasPublic = (API_BASE_URL: string) =>
    apiFetchPublic(`${API_BASE_URL}/seguridad/rutas/listarRutas/public`, { method: 'GET' });

/**
 * Ejecuta `DELETE URL calculada (DELETE_URL(id))` (cliente apiFetch).
 * Extraída de `PublicidadPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param DELETE_URL - Valor que se inserta en la ruta o en la query de la URL. (función que arma la URL a partir del id)
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteApi = (DELETE_URL: (id: string) => string, id: string) =>
    apiFetch(DELETE_URL(id), { method: 'DELETE' });

/**
 * Ejecuta `PUT URL calculada (UPDATE_URL(editandoId))` (cliente apiFetch; envía cuerpo).
 * Extraída de `PublicidadPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param UPDATE_URL - Valor que se inserta en la ruta o en la query de la URL. (función que arma la URL a partir del id)
 * @param editandoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putApi = (UPDATE_URL: (id: string) => string, editandoId: string, body: unknown) =>
    apiFetch(UPDATE_URL(editandoId), { method: 'PUT', body });

/**
 * Ejecuta `POST URL calculada (SAVE_URL)` (cliente apiFetch; envía cuerpo).
 * Extraída de `PublicidadPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param SAVE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postApi = (SAVE_URL: string, body: unknown) =>
    apiFetch(SAVE_URL, { method: 'POST', body });

/**
 * Ejecuta `PUT URL calculada (UPDATE_URL(id))` (cliente apiFetch; envía cuerpo).
 * Extraída de `PublicidadPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param UPDATE_URL - Valor que se inserta en la ruta o en la query de la URL. (función que arma la URL a partir del id)
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putApi2 = (UPDATE_URL: (id: string) => string, id: string, body: unknown) =>
    apiFetch(UPDATE_URL(id), {
        method: 'PUT',
        body,
      });
