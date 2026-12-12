// Servicio HTTP de GestionPersonas.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET {API}/perfil/seguridad/tipo/documentos` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadTipoDocumentos = (API: string) =>
    apiFetch(`${API}/perfil/seguridad/tipo/documentos`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/perfil/seguridad/listar/tipo/genero` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoGenero = (API: string) =>
    apiFetch(`${API}/perfil/seguridad/listar/tipo/genero`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/perfil/seguridad/listar/tipo/nacionalidad` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoNacionalidad = (API: string) =>
    apiFetch(`${API}/perfil/seguridad/listar/tipo/nacionalidad`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/perfil/seguridad/listar/tipo/prefijo` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarTipoPrefijo = (API: string) =>
    apiFetch(`${API}/perfil/seguridad/listar/tipo/prefijo`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/config/global/creacion/usu/tenant/global/selects` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCreacionUsuTenantGlobalSelects = (API: string) =>
    apiFetch(`${API}/config/global/creacion/usu/tenant/global/selects`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/config/tenant/tipo/listar/globales/contexto/roles` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoListarGlobalesContextoRoles = (API: string) =>
    apiFetch(`${API}/config/tenant/tipo/listar/globales/contexto/roles`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/config/permisos/creacion/admin/tenant/corporativos` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPermisosCreacionAdminTenantCorporativos = (API: string) =>
    apiFetch(`${API}/config/permisos/creacion/admin/tenant/corporativos`, { method: 'GET' });

/**
 * Ejecuta `GET {API}/registro/listarRegistro` (cliente apiFetch).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const listarPersonasPaginado = async (API: string, page: number, limit: number, q: string) => {
    // Datos personales: el backend decide si este usuario tiene derecho a recibirlos.
    const params = new URLSearchParams({ page: String(page), limit: String(limit), incluir: 'datosPersonales' });
    if (q) params.set('q', q);
    const res = await apiFetch(`${API}/registro/listarRegistro?${params.toString()}`, { method: 'GET' });
    return { data: res?.usuarios ?? [], total: Number(res?.total ?? res?.usuarios?.length ?? 0) };
};

export const getRegistroListarRegistro = (API: string) =>
    apiFetch(`${API}/registro/listarRegistro`, { method: 'GET' });

/**
 * Ejecuta `POST {API}/registro/client` (cliente apiFetch; envía cuerpo).
 * Extraída de `GestionPersonas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postRegistroClient = (API: string, payload: unknown) =>
    apiFetch(`${API}/registro/client`, { method: 'POST', body: payload });
