// Servicio HTTP de CuentaBancariaForm.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/tipo/documentos` (cliente apiFetch).
 * Extraída de `CuentaBancariaForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadTipoDocumentos = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/tipo/documentos`, { method: 'GET' });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/tipo/cuenta-bancaria` (cliente apiFetch).
 * Extraída de `CuentaBancariaForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoCuentaBancaria = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/tipo/cuenta-bancaria`, { method: 'GET' });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/bancos-colombia` (cliente apiFetch): el catálogo ÚNICO de bancos
 * (lista oficial SFC con el ID de Wompi cuando hay equivalencia). Es la misma lista que muestra la pestaña de
 * catálogo; antes este formulario leía solo el catálogo de Wompi, que quedaba vacío sin credenciales de Pagos a Terceros.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta de la URL. (string)
 *
 * @returns Promesa con `{ ok, total, conIdWompi, bancos }`.
 */
export const getPerfilSeguridadListarBancosCatalogo = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/bancos-colombia`, { method: 'GET' });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/cuenta-bancaria` (cliente apiFetch).
 * Extraída de `CuentaBancariaForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadCuentaBancaria = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/cuenta-bancaria`, { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (endpoint)` (cliente apiFetch; envía cuerpo).
 * Extraída de `CuentaBancariaForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param endpoint - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param editingId - Dato que forma parte del cuerpo/opciones de la petición. (null | string)
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (endpoint: string, editingId: null | string, payload: any) =>
    apiFetch(endpoint, {
                method: editingId ? 'PUT' : 'POST',
                body: payload,
            });

/**
 * Ejecuta `DELETE {API_BASE_URL}/perfil/seguridad/cuenta-bancaria/{deleteId}` (cliente apiFetch).
 * Extraída de `CuentaBancariaForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param deleteId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deletePerfilSeguridadCuentaBancaria = (API_BASE_URL: string, deleteId: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/cuenta-bancaria/${deleteId}`, {
                method: 'DELETE',
            });
