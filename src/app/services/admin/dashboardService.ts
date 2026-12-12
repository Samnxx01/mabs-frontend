// Servicio HTTP de Dashboard.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/governance/parametrizacion/global/{activeTenantGlobalId}` (cliente apiFetch).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param activeTenantGlobalId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getGovernanceParametrizacionGlobal = (activeTenantGlobalId: string) =>
    apiFetch(`/api/governance/parametrizacion/global/${adminEntityIdForPath(activeTenantGlobalId)}`, { method: 'GET' });

/**
 * Ejecuta `GET /api/registro/listarRegistro` (cliente apiFetch).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRegistroListarRegistro = () =>
    apiFetch('/api/registro/listarRegistro', { method: 'GET' });

/**
 * Ejecuta `PUT /api/seguridad/pruebas/actualizar/registro/{id}` (cliente apiFetch; envía cuerpo).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putSeguridadPruebasActualizarRegistro = (id: string, body: unknown) =>
    apiFetch(`/api/seguridad/pruebas/actualizar/registro/${adminEntityIdForPath(id)}`, { method: 'PUT', body });

/**
 * Ejecuta `GET /api/registro/admin/usuarios/{id}/historial-correo` (cliente apiFetch).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRegistroAdminUsuariosHistorialCorreo = (id: string) =>
    apiFetch(`/api/registro/admin/usuarios/${adminEntityIdForPath(id)}/historial-correo`, { method: 'GET' });

/**
 * Ejecuta `POST /api/registro/admin/usuarios/{id}/enviar-cambio-password` (cliente apiFetch).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postRegistroAdminUsuariosEnviarCambioPassword = (id: string) =>
    apiFetch(`/api/registro/admin/usuarios/${adminEntityIdForPath(id)}/enviar-cambio-password`,
                { method: 'POST' });

/**
 * Ejecuta `GET /api/registro/admin/password-caducidad/tipos` (cliente apiFetch).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRegistroAdminPasswordCaducidadTipos = () =>
    apiFetch('/api/registro/admin/password-caducidad/tipos', { method: 'GET' });

/**
 * Ejecuta `PUT /api/registro/admin/password-caducidad/tipos/{codigo}` (cliente apiFetch; envía cuerpo).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param codigo - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (string)
 * @param caducidadForm - Dato que forma parte del cuerpo/opciones de la petición. (objeto abierto)
 * @param dias - Dato que forma parte del cuerpo/opciones de la petición. (number)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putRegistroAdminPasswordCaducidadTipos = (codigo: string, caducidadForm: Record<string, unknown>, dias: number) =>
    apiFetch(`/api/registro/admin/password-caducidad/tipos/${encodeURIComponent(codigo)}`, {
                method: 'PUT',
                body: { ...caducidadForm, codigo, duracionDias: dias },
            });

/**
 * Ejecuta `POST /api/registro/admin/password-caducidad/asignar` (cliente apiFetch; envía cuerpo).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param caducidadUsuarios - Dato que forma parte del cuerpo/opciones de la petición. (string[])
 * @param tipoCaducidadCodigo - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postRegistroAdminPasswordCaducidadAsignar = (caducidadUsuarios: string[], tipoCaducidadCodigo: string) =>
    apiFetch('/api/registro/admin/password-caducidad/asignar', {
                method: 'POST', body: { usuarioIds: caducidadUsuarios, tipoCodigo: tipoCaducidadCodigo || null },
            });

/**
 * Ejecuta `DELETE /api/registro/admin/usuarios/{id}/definitivo` (cliente apiFetch).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteRegistroAdminUsuariosDefinitivo = (id: string) =>
    apiFetch(`/api/registro/admin/usuarios/${adminEntityIdForPath(id)}/definitivo`,
                { method: 'DELETE' });

/**
 * Ejecuta `POST /api/registro/admin/usuarios/{id}/cerrar-sesion` (cliente apiFetch; envía cuerpo).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postRegistroAdminUsuariosCerrarSesion = (id: string) =>
    apiFetch(`/api/registro/admin/usuarios/${adminEntityIdForPath(id)}/cerrar-sesion`,
                { method: 'POST', body: { motivo: 'Cierre manual desde Gestión de Usuarios' } });

/**
 * Ejecuta `PUT /api/governance/parametrizacion/global/{activeTenantGlobalId}` (cliente apiFetch; envía cuerpo).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param activeTenantGlobalId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param modo - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putGovernanceParametrizacionGlobal = (activeTenantGlobalId: string, modo: string) =>
    apiFetch(`/api/governance/parametrizacion/global/${adminEntityIdForPath(activeTenantGlobalId)}`, {
                method: 'PUT',
                body: { canCreateCorporativos: true, modoReferir: modo },
            });

/**
 * Ejecuta `PUT /api/governance/parametrizacion/global/{activeTenantGlobalId}` (cliente apiFetch; envía cuerpo).
 * Extraída de `Dashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param activeTenantGlobalId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param alcanceDraft - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putGovernanceParametrizacionGlobal2 = (activeTenantGlobalId: string, alcanceDraft: string) =>
    apiFetch(`/api/governance/parametrizacion/global/${adminEntityIdForPath(activeTenantGlobalId)}`, {
                method: 'PUT',
                body: { alcanceMultinivel: alcanceDraft },
            });
