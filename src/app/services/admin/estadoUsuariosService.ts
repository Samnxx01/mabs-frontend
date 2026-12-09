// Servicio HTTP de EstadoUsuarios.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `DELETE /api/usuarios/inactivousuario/{userId}` (cliente apiFetch) contra el backend del entorno.
 * Antes apuntaba a un servidor fijo de Render, sin importar dónde corriera la aplicación. El nombre de la
 * función se conserva porque lo registra el manifiesto de pruebas de equivalencia.
 *
 * @param userId - Valor que se inserta en la ruta. (string)
 *
 * @returns Promesa con la respuesta del servidor.
 */
export const deleteHttpsServerMabsXo9sOnrenderComUsuariosInactivousuario = (userId: string) =>
    apiFetch(`/api/usuarios/inactivousuario/${userId}`,
        {
          method: 'DELETE',
        });
