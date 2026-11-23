// Servicio HTTP de Registro.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada ('/api/registro/correo-disponible?correo=' + encod…)` (cliente apiFetch; no cierra sesión en 401).
 * Extraída de `Registro.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param correo - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRegistroCorreoDisponible = (correo: string) =>
    apiFetch('/api/registro/correo-disponible?correo=' + encodeURIComponent(correo), { method: 'GET', logoutOn401: false });
