// Servicio HTTP de RecuperarContrasenaToken.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetchPublic } from '@/app/services/api';

/**
 * Ejecuta `GET /api/recuperacion/seguridad/password/validar` (endpoint público, sin sesión; cabeceras propias).
 * Extraída de `RecuperarContrasenaToken.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tokenUrl - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRecuperacionSeguridadPasswordValidar = (tokenUrl: string) =>
    apiFetchPublic('/api/recuperacion/seguridad/password/validar', {
                    method: 'GET',
                    headers: { fantasma: tokenUrl },
                });

/**
 * Ejecuta `POST /api/recuperacion/seguridad/cambio/password/todos` (endpoint público, sin sesión; cabeceras propias, envía cuerpo).
 * Extraída de `RecuperarContrasenaToken.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tokenUrl - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param correoRegistrado - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param password - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postRecuperacionSeguridadCambioPasswordTodos = (tokenUrl: string, correoRegistrado: string, password: string) =>
    apiFetchPublic('/api/recuperacion/seguridad/cambio/password/todos', {
                method: 'POST',
                headers: { fantasma: tokenUrl },
                body: { correo: correoRegistrado, password },
            });
