// Servicio HTTP de DireccionCorporativa.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/parametrizacion/direccion/coporativa` (cliente apiFetch).
 * Extraída de `DireccionCorporativa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionDireccionCoporativa = () =>
    apiFetch('/api/config/parametrizacion/direccion/coporativa', { method: 'GET' });

/**
 * Ejecuta `GET /api/perfil/seguridad/listar/paises/departamentos/ciudades?paisId=1` (cliente apiFetch).
 * Extraída de `DireccionCorporativa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadListarPaisesDepartamentosCiudades = () =>
    apiFetch('/api/perfil/seguridad/listar/paises/departamentos/ciudades?paisId=1', { method: 'GET' });

/**
 * Ejecuta `GET /api/perfil/seguridad/listar/tipo/prefijo` (cliente apiFetch).
 * Extraída de `DireccionCorporativa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoPrefijo = () =>
    apiFetch('/api/perfil/seguridad/listar/tipo/prefijo', { method: 'GET' });

/**
 * Ejecuta `POST /api/configuracion/parametrizacion/direccion-publica` (cliente apiFetch; envía cuerpo).
 * Extraída de `DireccionCorporativa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param form - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfiguracionParametrizacionDireccionPublica = (form: unknown) =>
    apiFetch('/api/configuracion/parametrizacion/direccion-publica', {
        method: 'POST',
        body: form,
      });

/**
 * Ejecuta `PUT /api/configuracion/parametrizacion/actualizar/direccion-publica/{id}` (cliente apiFetch; envía cuerpo).
 * Extraída de `DireccionCorporativa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string o number)
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfiguracionParametrizacionActualizarDireccionPublica = (id: string | number, payload: unknown) =>
    apiFetch(`/api/configuracion/parametrizacion/actualizar/direccion-publica/${id}`, {
        method: 'PUT',
        body: payload,
      });
