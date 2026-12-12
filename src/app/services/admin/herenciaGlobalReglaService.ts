// Servicio HTTP de HerenciaGlobalRegla.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

const API = '/api/config/permisos/herencia-global';

/**
 * Ejecuta `GET {API}/catalogo?tenantGlobal={id}` (cliente apiFetch; con sesión).
 * Extraída de `HerenciaGlobalRegla.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCatalogo = (id: string) =>
    apiFetch(`${API}/catalogo?tenantGlobal=${encodeURIComponent(id)}`, { method: 'GET', useAuth: true });

/**
 * Ejecuta `GET {API}/tenants` (cliente apiFetch; con sesión).
 * Extraída de `HerenciaGlobalRegla.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTenants = () =>
    apiFetch(`${API}/tenants`, { method: 'GET', useAuth: true });

/**
 * Ejecuta `POST URL calculada (API)` (cliente apiFetch; con sesión, envía cuerpo).
 * Extraída de `HerenciaGlobalRegla.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tenantId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param modo - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param usuarioId - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param vistasSel - Dato que forma parte del cuerpo/opciones de la petición. (colección iterable de ids)
 * @param accionesSel - Dato que forma parte del cuerpo/opciones de la petición. (colección iterable de ids)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postApi = (tenantId: string, modo: string, usuarioId: string, vistasSel: Iterable<unknown>, accionesSel: Iterable<unknown>) =>
    apiFetch(API, {
        method: 'POST',
        useAuth: true,
        body: {
          tenantGlobal: tenantId,
          alcance: modo,
          ...(modo === 'USUARIO' ? { usuarioId } : {}),
          vistas: [...vistasSel],
          acciones: [...accionesSel],
        },
      });

/**
 * Ejecuta `DELETE {API}/{asignacion.id}` (cliente apiFetch; con sesión).
 * Extraída de `HerenciaGlobalRegla.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param asignacion - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteApi = (asignacion: { id: string | number }) =>
    apiFetch(`${API}/${encodeURIComponent(asignacion.id)}`, { method: 'DELETE', useAuth: true });
