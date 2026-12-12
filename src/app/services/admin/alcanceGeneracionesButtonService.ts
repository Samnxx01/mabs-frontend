// Servicio HTTP de AlcanceGeneracionesButton.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (endpoint)` (cliente apiFetch).
 * Extraída de `AlcanceGeneracionesButton.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param endpoint - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (endpoint: string) =>
    apiFetch(endpoint);

/**
 * Ejecuta `PUT URL calculada (endpoint)` (cliente apiFetch; envía cuerpo).
 * Extraída de `AlcanceGeneracionesButton.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param endpoint - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param config - Dato que forma parte del cuerpo/opciones de la petición. ({ roles })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putApi = (endpoint: string, config: { roles?: unknown }) =>
    apiFetch(endpoint, { method: 'PUT', body: { roles: config.roles } });
