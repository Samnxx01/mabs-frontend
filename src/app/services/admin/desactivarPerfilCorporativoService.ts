// Servicio HTTP de DesactivarPerfilCorporativo.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/parametrizacion/listarPerfil` (cliente apiFetch; con sesión).
 * Extraída de `DesactivarPerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionListarPerfil = () =>
    apiFetch('/api/config/parametrizacion/listarPerfil', {
        method: 'GET',
        useAuth: true
      });

/**
 * Ejecuta `GET /api/config/listar/represente/empresarial` (cliente apiFetch; con sesión).
 * Extraída de `DesactivarPerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigListarRepresenteEmpresarial = () =>
    apiFetch('/api/config/listar/represente/empresarial', {
        method: 'GET',
        useAuth: true
      });

/**
 * Ejecuta `DELETE /api/config/parametrizacion/desactivar/perfil/coporativa/{selectedPerfilId}` (cliente apiFetch; con sesión).
 * Extraída de `DesactivarPerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedPerfilId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfigParametrizacionDesactivarPerfilCoporativa = (selectedPerfilId: string) =>
    apiFetch(`/api/config/parametrizacion/desactivar/perfil/coporativa/${selectedPerfilId}`, {
        method: 'DELETE',
        useAuth: true
      });
