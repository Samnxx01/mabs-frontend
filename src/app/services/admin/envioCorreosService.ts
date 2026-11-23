// Servicio HTTP de EnvioCorreos.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/email-paleta/vigencia` (cliente apiFetch).
 * Extraída de `EnvioCorreos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getEmailPaletaVigencia = () =>
    apiFetch('/api/email-paleta/vigencia', { method: 'GET' });

/**
 * Ejecuta `PUT /api/email-paleta/vigencia` (cliente apiFetch; envía cuerpo).
 * Extraída de `EnvioCorreos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param minutos - Dato que forma parte del cuerpo/opciones de la petición. (number)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putEmailPaletaVigencia = (minutos: number) =>
    apiFetch('/api/email-paleta/vigencia', { method: 'PUT', body: { recuperacionMinutos: minutos } });
