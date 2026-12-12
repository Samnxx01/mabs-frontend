// Servicio HTTP de PerfilClienteForm.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Guarda el perfil con el contrato de transporte del dominio; el hook solo decide crear o actualizar. */
export const guardarPerfilCliente = (isCreating: boolean, profileData: object) => {
    if (isCreating) return apiFetch(`${API_BASE_URL}/perfil/seguridad/usuario`, { method: 'POST', body: profileData });
    return apiFetch(`${API_BASE_URL}/perfil/seguridad/actualizar/PerfilUsuario`, { method: 'PUT', body: profileData });
};

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/tipo/documentos` (cliente apiFetch).
 * Extraída de `PerfilClienteForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadTipoDocumentos = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/tipo/documentos`, {
                    method: 'GET'
                });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/tipo/genero` (cliente apiFetch).
 * Extraída de `PerfilClienteForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoGenero = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/tipo/genero`, {
                    method: 'GET'
                });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/tipo/nacionalidad` (cliente apiFetch).
 * Extraída de `PerfilClienteForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoNacionalidad = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/tipo/nacionalidad`, {
                    method: 'GET'
                });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/tipo/prefijo` (cliente apiFetch).
 * Extraída de `PerfilClienteForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoPrefijo = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/tipo/prefijo`, {
                    method: 'GET'
                });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/paises/departamentos/ciudades?paisId=1` (cliente apiFetch).
 * Extraída de `PerfilClienteForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadListarPaisesDepartamentosCiudades = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/paises/departamentos/ciudades?paisId=1`, {
                    method: 'GET'
                });

/**
 * Ejecuta `GET URL calculada (endpoint)` (cliente apiFetch; envía cuerpo).
 * Extraída de `PerfilClienteForm.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param endpoint - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param isCreating - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param profileData - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (endpoint: string, isCreating: boolean, profileData: unknown) =>
    apiFetch(endpoint, {
                method: isCreating ? 'POST' : 'PUT',
                body: profileData
            });
