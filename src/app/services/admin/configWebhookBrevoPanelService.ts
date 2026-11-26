// Servicio HTTP de ConfigWebhookBrevoPanel.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

const CONFIG_URL = '/api/membresia/seguridad/parametrizacion/webhook-brevo';

/**
 * Ejecuta `GET URL calculada (CONFIG_URL)` (cliente apiFetch).
 * Extraída de `ConfigWebhookBrevoPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/parametrizacion/webhook-brevo
 * Respuesta: { ok, data }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: useConfigWebhookBrevoPanel
 */
export const getApi = () =>
    apiFetch(CONFIG_URL, { method: 'GET' });

/**
 * Ejecuta `PUT URL calculada (CONFIG_URL)` (cliente apiFetch; envía cuerpo).
 * Extraída de `ConfigWebhookBrevoPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param habilitado - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param eventos - Dato que forma parte del cuerpo/opciones de la petición. (string[])
 * @param maxTraza - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param remitenteNombre - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param remitenteForzar - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param replyToEmail - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param replyToNombre - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: PUT /api/membresia/seguridad/parametrizacion/webhook-brevo
 * Respuesta: { ok, data }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: useConfigWebhookBrevoPanel
 */
export const putApi = (habilitado: boolean, eventos: string[], maxTraza: string, remitenteNombre: string, remitenteForzar: boolean, replyToEmail: string, replyToNombre: string) =>
    apiFetch(CONFIG_URL, {
        method: 'PUT',
        body: {
          habilitado,
          eventosActivos: eventos,
          maxEventosTraza: Number(maxTraza),
          remitenteNombre,
          remitenteForzar,
          replyToEmail,
          replyToNombre,
        },
      });

/**
 * Ejecuta `POST {CONFIG_URL}/regenerar-token` (cliente apiFetch).
 * Extraída de `ConfigWebhookBrevoPanel.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/membresia/seguridad/parametrizacion/webhook-brevo/regenerar-token
 * Respuesta: { ok, data con token }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: useConfigWebhookBrevoPanel
 */
export const postRegenerarToken = () =>
    apiFetch(`${CONFIG_URL}/regenerar-token`, { method: 'POST' });
