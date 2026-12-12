// Servicio HTTP de UsuarioHerenciaEstado.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `POST /api/config/permisos/creacion/admin/tenant/global/sincronizar-usuario` (cliente apiFetch; envía cuerpo).
 * Extraída de `UsuarioHerenciaEstado.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param usuarioId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postCreacionAdminTenantGlobalSincronizarUsuario = (usuarioId: string) =>
    apiFetch('/api/config/permisos/creacion/admin/tenant/global/sincronizar-usuario', {
        method: 'POST',
        body: { usuarioId: normalizePublicIdForApi(usuarioId) },
      });

/**
 * Ejecuta `GET /api/config/permisos/creacion/admin/tenant/global?{qs.toString()}` (cliente apiFetch).
 * Extraída de `UsuarioHerenciaEstado.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param qs - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantGlobal = (qs: { toString(): string }) =>
    apiFetch(`/api/config/permisos/creacion/admin/tenant/global?${qs.toString()}`, { method: 'GET' });
