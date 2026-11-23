// Servicio HTTP de AlcanceTenantsMultinivelDialog.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (rutaAlcance(fila))` (cliente apiFetch).
 * Extraída de `AlcanceTenantsMultinivelDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param rutaAlcance - Valor que se inserta en la ruta o en la query de la URL. (any)
 * @param fila - Valor que se inserta en la ruta o en la query de la URL. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = (rutaAlcance: any, fila: any) =>
    apiFetch(rutaAlcance(fila), { method: 'GET' });

/**
 * Ejecuta `PUT URL calculada (rutaAlcance(f))` (cliente apiFetch; envía cuerpo).
 * Extraída de `AlcanceTenantsMultinivelDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param rutaAlcance - Valor que se inserta en la ruta o en la query de la URL. (any)
 * @param f - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putApi = (rutaAlcance: any, f: any) =>
    apiFetch(rutaAlcance(f), {
            method: 'PUT',
            body: { alcanceMultinivel: f.nuevo },
        });
