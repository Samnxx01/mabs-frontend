// Servicio HTTP de ParametrizacionCierreSesionDialog.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

const ENDPOINT = '/api/registro/admin/usuarios/cierre-sesion/parametrizacion';

/**
 * Ejecuta `GET URL calculada (ENDPOINT)` (cliente apiFetch).
 * Extraída de `ParametrizacionCierreSesionDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = () =>
    apiFetch(ENDPOINT);

/**
 * Ejecuta `PUT URL calculada (ENDPOINT)` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCierreSesionDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param alcance - Dato que forma parte del cuerpo/opciones de la petición. ({ tipo, tenantId })
 * @param selectedRoles - Dato que forma parte del cuerpo/opciones de la petición. (string[])
 * @param activo - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putApi = (alcance: { tipo?: unknown; tenantId?: unknown }, selectedRoles: string[], activo: boolean) =>
    apiFetch(ENDPOINT, { method: 'PUT', body: {
        scopeTipo: alcance.tipo, tenantId: alcance.tenantId, roles: selectedRoles, activo,
      } });
