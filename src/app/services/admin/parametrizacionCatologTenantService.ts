// Servicio HTTP de ParametrizacionCatologTenant.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch, type ApiHeaders } from '@/app/services/api';
import { leerProp } from '@/app/services/comun/objetoAbierto';

/** Estado de edición de un nivel de generación (campos que viajan en el PUT). */
export interface EstadoEdicionNivelGeneracion {
  id: string;
  nombre: string;
  descripcion: string;
  generation_tenant: string;
}

/** Descriptor de endpoint con el método HTTP a usar. */
export interface EndpointConMetodo {
  method?: string;
}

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
 * @param item - Dato que forma parte del cuerpo/opciones de la petición. (unknown; solo se lee `securityPlatform`)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putAccesoGlobalesJerarquiaRolesParametrizacion = (id: string, item: unknown) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/${id}`, {
        method: 'PUT',
        body: {
          securityPlatform: !leerProp(item, 'securityPlatform'),
        },
      });

/**
 * Ejecuta `PUT /api/config/tenant/tipo/acceso/globales/jerarquia/roles/{nvlListEditState.id}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param nvlListEditState - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (EstadoEdicionNivelGeneracion)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putTipoAccesoGlobalesJerarquiaRoles = (nvlListEditState: EstadoEdicionNivelGeneracion) =>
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
 * @param payload - Valor que se inserta en la ruta o en la query de la URL. ({ nvl, generation_tenant })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoAccesoGlobalesJerarquiaRoles3 = (payload: { nvl: string | number | boolean; generation_tenant: string | number | boolean }) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles?nvl=${encodeURIComponent(payload.nvl)}&generation_tenant=${encodeURIComponent(payload.generation_tenant)}`,
        { method: 'GET' });

/**
 * Ejecuta `POST /api/config/tenant/tipo/acceso/globales/jerarquia/roles` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postTipoAccesoGlobalesJerarquiaRoles = (payload: unknown) =>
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
 * @param catalogBody - Valor que se inserta en la ruta o en la query de la URL. ({ nvl, generation_tenant })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoAccesoGlobalesJerarquiaRoles4 = (catalogBody: { nvl?: unknown; generation_tenant?: unknown }) =>
    apiFetch(`/api/config/tenant/tipo/acceso/globales/jerarquia/roles?nvl=${encodeURIComponent(String(catalogBody.nvl ?? ''))}&generation_tenant=${encodeURIComponent(String(catalogBody.generation_tenant ?? ''))}`,
          { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (path)` (cliente apiFetch; cabeceras propias).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param path - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param ep - Dato que forma parte del cuerpo/opciones de la petición. (EndpointConMetodo)
 * @param headers - Cabeceras HTTP adicionales de la petición. (ApiHeaders)
 * @param hasBody - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param catalogBody - Dato que forma parte del cuerpo/opciones de la petición. (objeto abierto)
 * @param securityPlatform - Dato que forma parte del cuerpo/opciones de la petición. (boolean o 'true'/'false')
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (path: string, ep: EndpointConMetodo, headers: ApiHeaders | undefined, hasBody: boolean, catalogBody: Record<string, unknown> | undefined, securityPlatform: unknown) =>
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
 * @param existingConfig - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (unknown; se lee `_id` o `iud`)
 * @param securityPlatform - Dato que forma parte del cuerpo/opciones de la petición. (unknown; solo `true` cuenta como activo)
 * @param parentId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getAccesoGlobalesJerarquiaRolesParametrizacion5 = (existingConfig: unknown, securityPlatform: unknown, parentId: string) => {
    const idExistente = leerProp(existingConfig, '_id') || leerProp(existingConfig, 'iud');
    return apiFetch(idExistente
              ? `/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/${idExistente}`
              : '/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion',
            {
              method: idExistente ? 'PUT' : 'POST',
              body: idExistente
                ? {
                    securityPlatform: securityPlatform === true,
                  }
                : {
                    nvlGeneracionGlobalId: parentId,
                    securityPlatform: securityPlatform === true,
                  },
            });
};

/**
 * Ejecuta `PATCH /api/seguridad/dominio/{getField(ep.id, 'id')}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param getField - Valor que se inserta en la ruta o en la query de la URL. (función que lee un campo del formulario)
 * @param ep - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const patchSeguridadDominio = (getField: (endpointId: string, campo: string) => string, ep: { id: string }, body: unknown) =>
    apiFetch(`/api/seguridad/dominio/${encodeURIComponent(getField(ep.id, 'id'))}`, { method: 'PATCH', body });

/**
 * Ejecuta `GET URL calculada (path)` (cliente apiFetch; cabeceras propias).
 * Extraída de `ParametrizacionCatologTenant.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param path - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param ep - Dato que forma parte del cuerpo/opciones de la petición. (EndpointConMetodo)
 * @param headers - Cabeceras HTTP adicionales de la petición. (ApiHeaders)
 * @param hasBody - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi2 = (path: string, ep: EndpointConMetodo, headers: ApiHeaders | undefined, hasBody: boolean, body: unknown) =>
    apiFetch(path, { method: ep.method, headers, ...(hasBody ? { body } : {}) });
