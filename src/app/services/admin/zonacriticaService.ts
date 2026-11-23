// Servicio HTTP de Zonacritica.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { MEMBRESIA_PRECIO_LIST_URL, MONEDAS_LIST_URL, membresiaPrecioDesactivarPath, membresiaPrecioEliminarPath, monedaEliminarPath } from './parametrizacionMembresiaApi';
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (MEMBRESIA_PRECIO_LIST_URL)` (cliente apiFetch).
 * Extraída de `Zonacritica.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = () =>
    apiFetch(MEMBRESIA_PRECIO_LIST_URL, { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (MONEDAS_LIST_URL)` (cliente apiFetch).
 * Extraída de `Zonacritica.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi2 = () =>
    apiFetch(MONEDAS_LIST_URL, { method: 'GET' });

/**
 * Ejecuta `DELETE URL calculada (membresiaPrecioDesactivarPath(idDesactivar))` (cliente apiFetch).
 * Extraída de `Zonacritica.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param idDesactivar - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteApi = (idDesactivar: string) =>
    apiFetch(membresiaPrecioDesactivarPath(idDesactivar), { method: 'DELETE' });

/**
 * Ejecuta `DELETE URL calculada (membresiaPrecioEliminarPath(idEliminar))` (cliente apiFetch).
 * Extraída de `Zonacritica.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param idEliminar - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteApi2 = (idEliminar: string) =>
    apiFetch(membresiaPrecioEliminarPath(idEliminar), { method: 'DELETE' });

/**
 * Ejecuta `DELETE URL calculada (monedaEliminarPath(idMonedaEliminar))` (cliente apiFetch).
 * Extraída de `Zonacritica.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param idMonedaEliminar - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteApi3 = (idMonedaEliminar: string) =>
    apiFetch(monedaEliminarPath(idMonedaEliminar), { method: 'DELETE' });
