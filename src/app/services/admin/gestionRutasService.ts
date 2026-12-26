// Servicio HTTP de GestionRutas.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `PUT /api/seguridad/pruebas/actualizar/registro/{id}` (cliente apiFetch; envía cuerpo).
 * El cuerpo se entrega como objeto: apiFetch ya lo serializa (serializarlo aquí lo enviaba como texto JSON).
 * Extraída de `GestionRutas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putSeguridadPruebasActualizarRegistro = (id: string, body: unknown) =>
    apiFetch(`/api/seguridad/pruebas/actualizar/registro/${id}`, { method: 'PUT', body });
