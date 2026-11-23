// Servicio HTTP de AuditoriaCorreoActivacionDialog.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { encodePublicIdForPath } from '@/app/utils/entityPublicId';
import { apiFetch } from '@/app/services/api';

const AUDITORIA_CORREO_URL = '/api/membresia/seguridad/auditoria/correo-activacion';

/**
 * Ejecuta `PATCH {AUDITORIA_CORREO_URL}/{id}/correo` (cliente apiFetch; envía cuerpo).
 * Extraída de `AuditoriaCorreoActivacionDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param correo - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param reenviarAlGuardar - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const patchCorreo = (id: string, correo: string, reenviarAlGuardar: boolean) =>
    apiFetch(`${AUDITORIA_CORREO_URL}/${encodePublicIdForPath(id)}/correo`, {
        method: 'PATCH',
        body: { correo, reenviar: reenviarAlGuardar },
      });

/**
 * Ejecuta `POST {AUDITORIA_CORREO_URL}/{id}/reenviar` (cliente apiFetch).
 * Extraída de `AuditoriaCorreoActivacionDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postReenviar = (id: string) =>
    apiFetch(`${AUDITORIA_CORREO_URL}/${encodePublicIdForPath(id)}/reenviar`, { method: 'POST' });

/**
 * Ejecuta `GET {AUDITORIA_CORREO_URL}?{params.toString()}` (cliente apiFetch).
 * Extraída de `AuditoriaCorreoActivacionDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param params - Valor que se inserta en la ruta o en la query de la URL. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (params: any) =>
    apiFetch(`${AUDITORIA_CORREO_URL}?${params.toString()}`, { method: 'GET' });
