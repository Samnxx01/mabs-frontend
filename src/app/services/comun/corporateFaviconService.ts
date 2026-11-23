// Servicio HTTP de CorporateFavicon.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/seo/configuracion/publico` (cliente apiFetch; no cierra sesión en 401).
 * Extraída de `CorporateFavicon.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getSeoConfiguracionPublico = () =>
    apiFetch('/api/seo/configuracion/publico', { method: 'GET', useAuth: false, logoutOn401: false });
