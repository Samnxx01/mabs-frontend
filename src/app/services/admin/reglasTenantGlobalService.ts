// Servicio HTTP de ReglasTenantGlobal.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/tenant/tipo/listar/globales/contexto/roles` (cliente apiFetch).
 * Extraída de `ReglasTenantGlobal.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getTipoListarGlobalesContextoRoles = () =>
    apiFetch('/api/config/tenant/tipo/listar/globales/contexto/roles', {
        method: 'GET',
      });
