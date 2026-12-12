// Servicio HTTP de RepresentanteEmpresarial.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/listar/represente/empresarial` (cliente apiFetch; con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigListarRepresenteEmpresarial = () =>
    apiFetch('/api/config/listar/represente/empresarial', {
      method: 'GET',
      useAuth: true,
    });

/**
 * Ejecuta `GET /api/perfil/seguridad/tipo/documentos` (cliente apiFetch; con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadTipoDocumentos = () =>
    apiFetch('/api/perfil/seguridad/tipo/documentos', { method: 'GET', useAuth: true });

/**
 * Ejecuta `GET /api/perfil/seguridad/listar/tipo/nacionalidad` (cliente apiFetch; con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoNacionalidad = () =>
    apiFetch('/api/perfil/seguridad/listar/tipo/nacionalidad', { method: 'GET', useAuth: true });

/**
 * Ejecuta `GET /api/perfil/seguridad/listar/tipo/prefijo` (cliente apiFetch; con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoPrefijo = () =>
    apiFetch('/api/perfil/seguridad/listar/tipo/prefijo', { method: 'GET', useAuth: true });

/**
 * Ejecuta `POST /api/configuracion/parametrizacion/representante` (cliente apiFetch; envía cuerpo, con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param form - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfiguracionParametrizacionRepresentante = (form: unknown) =>
    apiFetch('/api/configuracion/parametrizacion/representante', {
        method: 'POST',
        body: form,
        useAuth: true,
      });

/**
 * Ejecuta `PUT /api/configuracion/parametrizacion/representante/{representanteSeleccionadoId}` (cliente apiFetch; envía cuerpo, con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param representanteSeleccionadoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param updateForm - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfiguracionParametrizacionRepresentante = (representanteSeleccionadoId: string, updateForm: unknown) =>
    apiFetch(`/api/configuracion/parametrizacion/representante/${representanteSeleccionadoId}`, {
        method: 'PUT',
        body: updateForm,
        useAuth: true,
      });

/**
 * Ejecuta `DELETE /api/configuracion/parametrizacion/representante/{representanteSeleccionadoId}` (cliente apiFetch; con sesión).
 * Extraída de `RepresentanteEmpresarial.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param representanteSeleccionadoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfiguracionParametrizacionRepresentante = (representanteSeleccionadoId: string) =>
    apiFetch(`/api/configuracion/parametrizacion/representante/${representanteSeleccionadoId}`, {
        method: 'DELETE',
        useAuth: true,
      });
