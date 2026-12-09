// Servicio HTTP de Perfil.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET {apiBaseUrl}/seguridad/rutas/mis-vistas-marco` (cliente apiFetch; con sesión, no cierra sesión en 401).
 * Extraída de `Perfil.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param apiBaseUrl - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeguridadRutasMisVistasMarco = (apiBaseUrl: string = import.meta.env.VITE_API_BASE_URL ?? '/api') =>
    apiFetch(`${apiBaseUrl}/seguridad/rutas/mis-vistas-marco`, { method: 'GET', useAuth: true, logoutOn401: false });

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/visualizando/usuario` (cliente apiFetch; no cierra sesión en 401).
 * Extraída de `Perfil.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadVisualizandoUsuario = (API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api') =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/visualizando/usuario`, {
                method: 'GET',
                // Un perfil aún no creado/no autorizado se maneja en esta pantalla;
                // no debe convertir una consulta de recurso en cierre de sesión global.
                logoutOn401: false,
            });
