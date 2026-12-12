// Servicio HTTP de LogosCorporativos.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/parametrizacion/listar/logos/coporativa{query}` (cliente apiFetch; con sesión).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param query - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionListarLogosCoporativa = (query: string) =>
    apiFetch(`/api/config/parametrizacion/listar/logos/coporativa${query}`, {
        method: 'GET',
        useAuth: true
      });

/**
 * Ejecuta `GET /api/config/parametrizacion/listar/tenantglobal/logos/destino` (cliente apiFetch; con sesión, no cierra sesión en 401).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getParametrizacionListarTenantglobalLogosDestino = () =>
    apiFetch('/api/config/parametrizacion/listar/tenantglobal/logos/destino', {
          method: 'GET',
          useAuth: true,
          logoutOn401: false
        });

/**
 * Ejecuta `GET /api/config/parametrizacion/listar/logos/coporativa/{id}` (cliente apiFetch).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionListarLogosCoporativa2 = (id: string) =>
    apiFetch(`/api/config/parametrizacion/listar/logos/coporativa/${id}`, {
        method: 'GET'
      });

/**
 * Ejecuta `PUT /api/config/parametrizacion/activar/logos/coporativa/{selectedLogo.id}` (cliente apiFetch; con sesión).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedLogo - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfigParametrizacionActivarLogosCoporativa = (selectedLogo: { id: string | number }) =>
    apiFetch(`/api/config/parametrizacion/activar/logos/coporativa/${selectedLogo.id}`, {
        method: 'PUT',
        useAuth: true
      });

/**
 * Ejecuta `DELETE /api/config/parametrizacion/eliminar/logos/coporativa/{selectedLogo.id}` (cliente apiFetch; con sesión).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedLogo - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfigParametrizacionEliminarLogosCoporativa = (selectedLogo: { id: string | number }) =>
    apiFetch(`/api/config/parametrizacion/eliminar/logos/coporativa/${selectedLogo.id}`, {
        method: 'DELETE',
        useAuth: true
      });

/**
 * Ejecuta `DELETE /api/config/parametrizacion/eliminar/logos/coporativa/{logoId}` (cliente apiFetch; con sesión).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param logoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfigParametrizacionEliminarLogosCoporativa2 = (logoId: string) =>
    apiFetch(`/api/config/parametrizacion/eliminar/logos/coporativa/${logoId}`, {
        method: 'DELETE',
        useAuth: true
      });

/**
 * Ejecuta `PUT /api/config/parametrizacion/desactivar/logos/coporativa/{selectedLogo.id}` (cliente apiFetch; con sesión).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedLogo - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfigParametrizacionDesactivarLogosCoporativa = (selectedLogo: { id: string | number }) =>
    apiFetch(`/api/config/parametrizacion/desactivar/logos/coporativa/${selectedLogo.id}`, {
        method: 'PUT',
        useAuth: true
      });

/**
 * Ejecuta `PUT /api/config/parametrizacion/desactivar/logos/coporativa/{logoId}` (cliente apiFetch; con sesión).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param logoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfigParametrizacionDesactivarLogosCoporativa2 = (logoId: string) =>
    apiFetch(`/api/config/parametrizacion/desactivar/logos/coporativa/${logoId}`, {
        method: 'PUT',
        useAuth: true
      });

/**
 * Ejecuta `PUT /api/config/parametrizacion/publico/logos/coporativa/{logoId}` (cliente apiFetch; con sesión, envía cuerpo).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param logoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param nextValue - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfigParametrizacionPublicoLogosCoporativa = (logoId: string, nextValue: boolean) =>
    apiFetch(`/api/config/parametrizacion/publico/logos/coporativa/${logoId}`, {
        method: 'PUT',
        useAuth: true,
        body: { estadoPublico: nextValue }
      });

/**
 * Ejecuta `PUT /api/config/parametrizacion/dimensiones/logos/coporativa/{dimsLogo.id}` (cliente apiFetch; con sesión, envía cuerpo).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param dimsLogo - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 * @param dimsDraft - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfigParametrizacionDimensionesLogosCoporativa = (dimsLogo: { id: string | number }, dimsDraft: unknown) =>
    apiFetch(`/api/config/parametrizacion/dimensiones/logos/coporativa/${dimsLogo.id}`, {
        method: 'PUT',
        useAuth: true,
        body: { dimensiones: dimsDraft }
      });

/**
 * Ejecuta `POST /api/config/parametrizacion/guardar/logos/coporativa` (cliente apiFetch; envía cuerpo).
 * Extraída de `LogosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param formData - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfigParametrizacionGuardarLogosCoporativa = (formData: unknown) =>
    apiFetch('/api/config/parametrizacion/guardar/logos/coporativa', {
        method: 'POST',
        body: formData
      });
