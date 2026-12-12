// Servicio HTTP de ParametrosGobernanza.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/permisos/corporativo/listar/catalogo/tenant/corporativo` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCorporativoListarCatalogoTenantCorporativo = () =>
    apiFetch('/api/config/permisos/corporativo/listar/catalogo/tenant/corporativo', { method: 'GET' });

/**
 * Ejecuta `POST /api/config/permisos/corporativo/inicializar/catalogo` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfigPermisosCorporativoInicializarCatalogo = () =>
    apiFetch('/api/config/permisos/corporativo/inicializar/catalogo', { method: 'POST' });

/**
 * Ejecuta `GET /api/config/tenant/tipo/sincronizar/jerarquia/diff-padre?saId={saIdSeleccionadoActualizar}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param saIdSeleccionadoActualizar - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTenantTipoSincronizarJerarquiaDiffPadre = (saIdSeleccionadoActualizar: string) =>
    apiFetch(`/api/config/tenant/tipo/sincronizar/jerarquia/diff-padre?saId=${encodeURIComponent(saIdSeleccionadoActualizar)}`, { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/global?{qsSync.toString()}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param qsSync - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantGlobal = (qsSync: { toString(): string }) =>
    apiFetch(`/api/config/permisos/creacion/admin/tenant/global?${qsSync.toString()}`,
          { method: 'GET' });

/**
 * Ejecuta `GET /api/seguridad/rutas/listarRutas/admin` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadRutasListarRutasAdmin = () =>
    apiFetch('/api/seguridad/rutas/listarRutas/admin', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/parametrizacion/widget/branding/acciones/publico` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getParametrizacionWidgetBrandingAccionesPublico = () =>
    apiFetch('/api/config/parametrizacion/widget/branding/acciones/publico', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/global/creacion/usu/tenant/superadmin/{selectedId}/formulario` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCreacionUsuTenantSuperadminFormulario = (selectedId: string) =>
    apiFetch(`/api/config/global/creacion/usu/tenant/superadmin/${selectedId}/formulario`,
          { method: 'GET' });

/**
 * Ejecuta `GET /api/config/global/creacion/usu/tenant/global/{tenantGlobalId}/formulario` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tenantGlobalId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCreacionUsuTenantGlobalFormulario = (tenantGlobalId: string) =>
    apiFetch(`/api/config/global/creacion/usu/tenant/global/${encodeURIComponent(tenantGlobalId)}/formulario`,
          { method: 'GET' });

/**
 * Ejecuta `GET /api/registro/jerarquia/usuarios` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param controller - Dato que forma parte del cuerpo/opciones de la petición. (AbortController o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRegistroJerarquiaUsuarios = (controller: { signal?: AbortSignal }) =>
    apiFetch('/api/registro/jerarquia/usuarios', {
        method: 'GET',
        signal: controller.signal,
      });

/**
 * Ejecuta `GET /api/config/permisos/listar/usu/tenant/libres?soloMios=false&tenantGlobal={tgId}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tgId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosListarUsuTenantLibres = (tgId: string) =>
    apiFetch(`/api/config/permisos/listar/usu/tenant/libres?soloMios=false&tenantGlobal=${tgId}`,
        { method: 'GET' });

/**
 * Ejecuta `GET URL calculada ('/api/config/permisos/listar/usu/tenant/libres?us…)` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param usuarioId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosListarUsuTenantLibres2 = (usuarioId: string) =>
    apiFetch('/api/config/permisos/listar/usu/tenant/libres?usuarioId=' + usuarioId + '&soloMios=false',
        { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/global?{qs.toString()}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param qs - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantGlobal2 = (qs: { toString(): string }) =>
    apiFetch(`/api/config/permisos/creacion/admin/tenant/global?${qs.toString()}`, {
        method: 'GET',
      });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/global?{qs.toString()}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param qs - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantGlobal3 = (qs: { toString(): string }) =>
    apiFetch(`/api/config/permisos/creacion/admin/tenant/global?${qs.toString()}`,
        { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/global?{syncQs.toString()}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param syncQs - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantGlobal4 = (syncQs: { toString(): string }) =>
    apiFetch(`/api/config/permisos/creacion/admin/tenant/global?${syncQs.toString()}`,
        { method: 'GET' });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/global?soloActivos=true` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantGlobal5 = () =>
    apiFetch('/api/config/permisos/creacion/admin/tenant/global?soloActivos=true', {
        method: 'GET',
      });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/corporativos?tenantGlobal={tg}` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tg - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantCorporativos = (tg: string) =>
    apiFetch(`/api/config/permisos/creacion/admin/tenant/corporativos?tenantGlobal=${encodeURIComponent(tg)}`, {
        method: 'GET'
      });

/**
 * Ejecuta `GET /api/config/tenant/reglas/globales/delta` (cliente apiFetch; cabeceras propias).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param ruleId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigTenantReglasGlobalesDelta = (ruleId: string) =>
    apiFetch('/api/config/tenant/reglas/globales/delta', {
        method: 'GET',
        headers: { 'x-regla-id': ruleId },
      });

/**
 * Ejecuta `GET /api/config/tenant/tipo/sincronizar/jerarquia/diff-padre` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTenantTipoSincronizarJerarquiaDiffPadre2 = () =>
    apiFetch('/api/config/tenant/tipo/sincronizar/jerarquia/diff-padre', {
          method: 'GET',
        });

/**
 * Ejecuta `POST /api/config/tenant/tipo/sincronizar/jerarquia/counters-globales` (cliente apiFetch).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postTenantTipoSincronizarJerarquiaCountersGlobales = () =>
    apiFetch('/api/config/tenant/tipo/sincronizar/jerarquia/counters-globales', {
        method: 'POST',
      });

/**
 * Ejecuta `POST /api/config/tenant/tipo/sincronizar/jerarquia/aplicar-diff-padre` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrosGobernanza.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param diffPoliticasSel - Dato que forma parte del cuerpo/opciones de la petición. (colección iterable de ids)
 * @param diffVistasSel - Dato que forma parte del cuerpo/opciones de la petición. (colección iterable de ids)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postTenantTipoSincronizarJerarquiaAplicarDiffPadre = (diffPoliticasSel: Iterable<unknown>, diffVistasSel: Iterable<unknown>) =>
    apiFetch('/api/config/tenant/tipo/sincronizar/jerarquia/aplicar-diff-padre', {
        method: 'POST',
        body: JSON.stringify({
          politicasRuntimeIds: [...diffPoliticasSel],
          recursosIds: [...diffVistasSel],
        }),
      });
