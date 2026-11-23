// Servicio HTTP de DesactivarRepresentante.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `DELETE /api/config/parametrizacion/desactivar/repre/coporativa/{selectedRepresentativeId}` (cliente apiFetch; envía cuerpo, con sesión).
 * Extraída de `DesactivarRepresentante.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedRepresentativeId - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (string)
 * @param selectedAction - Dato que forma parte del cuerpo/opciones de la petición. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfigParametrizacionDesactivarRepreCoporativa = (selectedRepresentativeId: string, selectedAction: string) =>
    apiFetch(`/api/config/parametrizacion/desactivar/repre/coporativa/${selectedRepresentativeId}`, {
                method: 'DELETE',
                body: {
                    id: selectedRepresentativeId,
                    accion: selectedAction,
                },
                useAuth: true,
            });
