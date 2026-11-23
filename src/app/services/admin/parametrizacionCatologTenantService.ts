// Servicio HTTP de ParametrizacionCatologTenant.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/secuencia` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getGlobalesJerarquiaRolesParametrizacionSecuencia = () =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/secuencia', {
      method: 'GET',
    });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles?todos=true` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoAccesoGlobalesJerarquiaRoles = () =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles?todos=true', {
        method: 'GET',
      });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoAccesoGlobalesJerarquiaRoles2 = () =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getAccesoGlobalesJerarquiaRolesParametrizacion = () =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion?nvlGeneracionGlobalId={pid}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param pid - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getAccesoGlobalesJerarquiaRolesParametrizacion2 = (pid: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion?nvlGeneracionGlobalId=${encodeURIComponent(pid)}`,
        { method: 'GET' });

/**
 * Ejecuta `PUT /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/{id}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param item - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putAccesoGlobalesJerarquiaRolesParametrizacion = (id: string, item: any) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/${id}`, {
        method: 'PUT',
        body: {
          securityPlatform: !item?.securityPlatform,
        },
      });

/**
 * Ejecuta `PUT /api/config/tenant/tipo/acceso/globales/jerarquia/roles/{nvlListEditState.id}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param nvlListEditState - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putTipoAccesoGlobalesJerarquiaRoles = (nvlListEditState: any) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/${nvlListEditState.id}`, {
        method: 'PUT',
        body: {
          nombre: nvlListEditState.nombre.trim(),
          descripcion: nvlListEditState.descripcion.trim(),
          generation_tenant: nvlListEditState.generation_tenant.trim(),
        },
      });

/**
 * Ejecuta `DELETE /api/config/tenant/tipo/acceso/globales/jerarquia/roles/{id}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteTipoAccesoGlobalesJerarquiaRoles = (id: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/${id}`, {
        method: 'DELETE',
      });

/**
 * Ejecuta `DELETE /api/config/tenant/tipo/acceso/globales/jerarquia/roles/eliminar/{id}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteAccesoGlobalesJerarquiaRolesEliminar = (id: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/eliminar/${id}`, {
        method: 'DELETE',
      });

/**
 * Ejecuta `DELETE /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/desactivar/{id}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteGlobalesJerarquiaRolesParametrizacionDesactivar = (id: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/desactivar/${id}`, {
        method: 'DELETE',
      });

/**
 * Ejecuta `DELETE /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/eliminar/{id}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteGlobalesJerarquiaRolesParametrizacionEliminar = (id: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/eliminar/${id}`, {
        method: 'DELETE',
      });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/reintentos` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getGlobalesJerarquiaRolesParametrizacionReintentos = () =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/reintentos', {
        method: 'GET',
      });

/**
 * Ejecuta `PUT /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/reintentos` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param parsed - Dato que forma parte del cuerpo/opciones de la petición. (number)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putGlobalesJerarquiaRolesParametrizacionReintentos = (parsed: number) =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/reintentos', {
        method: 'PUT',
        body: { retryLimit: parsed },
      });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles?nvl={payload.nvl}&generation_tenant={payload.generation_tenant}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param payload - Valor que se inserta en la ruta o en la query de la URL. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoAccesoGlobalesJerarquiaRoles3 = (payload: any) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles?nvl=${encodeURIComponent(payload.nvl)}&generation_tenant=${encodeURIComponent(payload.generation_tenant)}`,
        { method: 'GET' });

/**
 * Ejecuta `POST /api/config/tenant/tipo/acceso/globales/jerarquia/roles` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postTipoAccesoGlobalesJerarquiaRoles = (payload: any) =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles', {
            method: 'POST',
            body: payload,
          });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion?nvlGeneracionGlobalId={parentId}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param parentId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getAccesoGlobalesJerarquiaRolesParametrizacion3 = (parentId: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion?nvlGeneracionGlobalId=${encodeURIComponent(parentId)}`,
          { method: 'GET' });

/**
 * Ejecuta `POST /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param parentId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param securityPlatform - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postAccesoGlobalesJerarquiaRolesParametrizacion = (parentId: string, securityPlatform: boolean) =>
    apiFetch('/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion', {
            method: 'POST',
            body: {
              nvlGeneracionGlobalId: parentId,
              securityPlatform,
            },
          });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles?nvl={String(catalogBody.nvl ?? '')}&generation_tenant={String(catalogBody.generation_t…}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param catalogBody - Valor que se inserta en la ruta o en la query de la URL. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoAccesoGlobalesJerarquiaRoles4 = (catalogBody: any) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles?nvl=${encodeURIComponent(String(catalogBody.nvl ?? ''))}&generation_tenant=${encodeURIComponent(String(catalogBody.generation_tenant ?? ''))}`,
          { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (path)` (cliente apiFetch; cabeceras propias).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param path - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param ep - Dato que forma parte del cuerpo/opciones de la petición. (any)
 * @param headers - Cabeceras HTTP adicionales de la petición. (any)
 * @param hasBody - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param catalogBody - Dato que forma parte del cuerpo/opciones de la petición. (any)
 * @param securityPlatform - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (path: string, ep: any, headers: any, hasBody: boolean, catalogBody: any, securityPlatform: any) =>
    apiFetch(path, {
              method: ep.method,
              headers,
              ...(hasBody
                ? {
                    body: {
                      ...catalogBody,
                      securityPlatform: Boolean(securityPlatform === true || securityPlatform === 'true'),
                    },
                  }
                : {}),
            });

/**
 * Ejecuta `GET /api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion?nvlGeneracionGlobalId={parentId}` (cliente apiFetch).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param parentId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getAccesoGlobalesJerarquiaRolesParametrizacion4 = (parentId: string) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion?nvlGeneracionGlobalId=${encodeURIComponent(parentId)}`,
            { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (existingConfig?._id || existingConfig?.iud ? `/ap…)` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param existingConfig - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (any)
 * @param securityPlatform - Dato que forma parte del cuerpo/opciones de la petición. (any)
 * @param parentId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getAccesoGlobalesJerarquiaRolesParametrizacion5 = (existingConfig: any, securityPlatform: any, parentId: string) =>
    apiFetch(existingConfig?._id || existingConfig?.iud
              ? `/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/${existingConfig?._id || existingConfig?.iud}`
              : '/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion',
            {
              method: existingConfig?._id || existingConfig?.iud ? 'PUT' : 'POST',
              body: existingConfig?._id || existingConfig?.iud
                ? {
                    securityPlatform: securityPlatform === true,
                  }
                : {
                    nvlGeneracionGlobalId: parentId,
                    securityPlatform: securityPlatform === true,
                  },
            });

/**
 * Ejecuta `PATCH /api/seguridad/dominio/{getField(ep.id, 'id')}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param getField - Valor que se inserta en la ruta o en la query de la URL. (any)
 * @param ep - Valor que se inserta en la ruta o en la query de la URL. (any)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const patchSeguridadDominio = (getField: any, ep: any, body: any) =>
    apiFetch(`/api/seguridad/dominio/${encodeURIComponent(getField(ep.id, 'id'))}`, { method: 'PATCH', body });

/**
 * Ejecuta `GET URL calculada (path)` (cliente apiFetch; cabeceras propias).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param path - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param ep - Dato que forma parte del cuerpo/opciones de la petición. (any)
 * @param headers - Cabeceras HTTP adicionales de la petición. (any)
 * @param hasBody - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi2 = (path: string, ep: any, headers: any, hasBody: boolean, body: any) =>
    apiFetch(path, { method: ep.method, headers, ...(hasBody ? { body } : {}) });
