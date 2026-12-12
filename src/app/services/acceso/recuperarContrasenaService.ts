// Servicio HTTP de RecuperarContrasena.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `POST /api/recuperacion/seguridad/password/todos` (cliente apiFetch; envía cuerpo).
 * Extraída de `RecuperarContrasena.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param correo - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param captcha - Dato que forma parte del cuerpo/opciones de la petición. ({ token })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postRecuperacionSeguridadPasswordTodos = (correo: string, captcha: { token?: unknown }) =>
    apiFetch('/api/recuperacion/seguridad/password/todos', {
                method: 'POST',
                body: { correo, turnstileToken: captcha.token },
            });
