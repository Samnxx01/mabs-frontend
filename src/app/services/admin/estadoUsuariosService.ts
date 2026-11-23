// Servicio HTTP de EstadoUsuarios.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `DELETE https://server-mabs-xo9s.onrender.com/api/usuarios/inactivousuario/{userId}` (cliente apiFetch).
 * Extraída de `EstadoUsuarios.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param userId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteHttpsServerMabsXo9sOnrenderComUsuariosInactivousuario = (userId: string) =>
    apiFetch(`https://server-mabs-xo9s.onrender.com/api/usuarios/inactivousuario/${userId}`,
        {
          method: 'DELETE',
        });
