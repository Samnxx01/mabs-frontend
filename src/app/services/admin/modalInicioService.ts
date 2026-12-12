// Servicio HTTP de ModalInicio.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/parametrizable/listar/todas/post` (cliente apiFetch).
 * Extraída de `ModalInicio.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getParametrizableListarPostPaginado = async (page: number, limit: number) => {
    const res = await apiFetch(`/api/parametrizable/listar/todas/post?page=${page}&limit=${limit}`, { method: 'GET' });
    return { data: res?.publicaciones ?? [], total: Number(res?.total ?? res?.publicaciones?.length ?? 0) };
};

export const getParametrizableListarTodasPost = () =>
    apiFetch('/api/parametrizable/listar/todas/post', {
                method: 'GET'
            });

/**
 * Ejecuta `DELETE /api/parametrizable/eliminar/contenido/{publicidad.id}` (cliente apiFetch).
 * Extraída de `ModalInicio.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param publicidad - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteParametrizableEliminarContenido = (publicidad: { id: string | number }) =>
    apiFetch(`/api/parametrizable/eliminar/contenido/${publicidad.id}`, {
                method: 'DELETE'
            });

/**
 * Ejecuta `PUT /api/parametrizable/actualizar/contenido/post/{selectedPublicidad.id}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ModalInicio.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param selectedPublicidad - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 * @param formDataToSend - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putParametrizableActualizarContenidoPost = (selectedPublicidad: { id: string | number }, formDataToSend: unknown) =>
    apiFetch(`/api/parametrizable/actualizar/contenido/post/${selectedPublicidad.id}`, {
                    method: 'PUT',
                    body: formDataToSend
                });

/**
 * Ejecuta `POST /api/parametrizable/guardar/contenido/post` (cliente apiFetch; envía cuerpo).
 * Extraída de `ModalInicio.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param formDataToSend - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postParametrizableGuardarContenidoPost = (formDataToSend: unknown) =>
    apiFetch('/api/parametrizable/guardar/contenido/post', {
                    method: 'POST',
                    body: formDataToSend
                });
