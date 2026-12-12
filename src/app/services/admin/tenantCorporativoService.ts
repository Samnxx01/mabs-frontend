// Servicio HTTP de TenantCorporativo.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch, type ApiHeaders } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/permisos/corporativo/listar/catalogo/tenant/corporativo` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCorporativoListarCatalogoTenantCorporativo = () =>
    apiFetch('/api/config/permisos/corporativo/listar/catalogo/tenant/corporativo', { method: 'GET' });

/**
 * Ejecuta `POST /api/config/permisos/corporativo/inicializar/catalogo` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfigPermisosCorporativoInicializarCatalogo = () =>
    apiFetch('/api/config/permisos/corporativo/inicializar/catalogo', { method: 'POST' });

/**
 * Ejecuta `GET /api/config/global/creacion/usu/tenant/global/selects` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCreacionUsuTenantGlobalSelects = () =>
    apiFetch('/api/config/global/creacion/usu/tenant/global/selects', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/corporativo/listar/nvl/global` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCorporativoListarNvlGlobal = () =>
    apiFetch('/api/config/permisos/corporativo/listar/nvl/global', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/corporativo/listar/nvl/corporativo` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCorporativoListarNvlCorporativo = () =>
    apiFetch('/api/config/permisos/corporativo/listar/nvl/corporativo', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/corporativo/listar/roles/tenant/corporativo` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCorporativoListarRolesTenantCorporativo = () =>
    apiFetch('/api/config/permisos/corporativo/listar/roles/tenant/corporativo', { method: 'GET' });

/**
 * Ejecuta `GET /api/configuracion/listar/coporativo/perfil/publico` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfiguracionListarCoporativoPerfilPublico = () =>
    apiFetch('/api/configuracion/listar/coporativo/perfil/publico', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/corporativo/listar/tenant` (cliente apiFetch).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigPermisosCorporativoListarTenant = () =>
    apiFetch('/api/config/permisos/corporativo/listar/tenant', { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (path)` (cliente apiFetch; cabeceras propias).
 * Extraída de `TenantCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param path - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param endpoint - Dato que forma parte del cuerpo/opciones de la petición. ({ method })
 * @param headers - Cabeceras HTTP adicionales de la petición. (ApiHeaders | undefined)
 * @param hasBody - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (path: string, endpoint: { method?: string }, headers: ApiHeaders | undefined, hasBody: boolean, body: unknown) =>
    apiFetch(path, {
        method: endpoint.method,
        headers,
        ...(hasBody ? { body } : {}),
      });
