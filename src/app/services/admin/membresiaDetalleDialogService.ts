// Servicio HTTP de MembresiaDetalleDialog.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { membresiaPrecioUpdatePath } from './parametrizacionMembresiaApi';
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (membresiaPrecioUpdatePath(id))` (cliente apiFetch).
 * Extraída de `MembresiaDetalleDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/crear/parametrizacion/membresia/{id}
 * Respuesta: { success, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useMembresiaDetalle
 */
export const getApi = (id: string) =>
    apiFetch(membresiaPrecioUpdatePath(id), { method: 'GET' });
