// Servicio HTTP de Footer.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `POST /api/publicidad/suscribir` (cliente apiFetch; envía cuerpo, no cierra sesión en 401).
 * Extraída de `Footer.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param newsletterEmail - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postPublicidadSuscribir = (newsletterEmail: string) =>
    apiFetch('/api/publicidad/suscribir', { method: 'POST', body: { correo: newsletterEmail.trim().toLowerCase() }, logoutOn401: false });

/**
 * Ejecuta `GET /api/configuracion/listar/user/coporativo/perfil/publico` (cliente apiFetch; con sesión, no cierra sesión en 401).
 * Extraída de `Footer.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getListarUserCoporativoPerfilPublico = () =>
    apiFetch('/api/configuracion/listar/user/coporativo/perfil/publico', {
                        method: 'GET',
                        useAuth: true,
                        logoutOn401: false,
                    });
