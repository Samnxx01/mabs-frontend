// Servicio HTTP de AlcanceTenantsMultinivelDialog.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (rutaAlcance(fila))` (cliente apiFetch).
 * Extraída de `AlcanceTenantsMultinivelDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param rutaAlcance - Valor que se inserta en la ruta o en la query de la URL. (función que arma la URL a partir de la fila)
 * @param fila - Valor que se inserta en la ruta o en la query de la URL. (fila sobre la que se consulta)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getApi = <F>(rutaAlcance: (fila: F) => string, fila: F) =>
    apiFetch(rutaAlcance(fila), { method: 'GET' });

/**
 * Ejecuta `PUT URL calculada (rutaAlcance(f))` (cliente apiFetch; envía cuerpo).
 * Extraída de `AlcanceTenantsMultinivelDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param rutaAlcance - Valor que se inserta en la ruta o en la query de la URL. (función que arma la URL a partir de la fila)
 * @param f - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (fila con el alcance nuevo en `nuevo`)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putApi = <F extends { nuevo?: unknown }>(rutaAlcance: (fila: F) => string, f: F) =>
    apiFetch(rutaAlcance(f), {
            method: 'PUT',
            body: { alcanceMultinivel: f.nuevo },
        });
