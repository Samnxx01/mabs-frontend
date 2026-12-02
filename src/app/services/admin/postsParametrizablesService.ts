// Servicio HTTP de PostsParametrizables.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/parametrizable/listar/todas/post` (cliente apiFetch).
 * Extraída de `PostsParametrizables.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getParametrizableListarPostPaginado = async (page: number, limit: number) => {
    const res = await apiFetch(`/api/parametrizable/listar/todas/post?page=${page}&limit=${limit}`, { method: 'GET' });
    return { data: (res?.publicaciones ?? []) as any[], total: Number(res?.total ?? res?.publicaciones?.length ?? 0) };
};

export const getParametrizableListarTodasPost = () =>
    apiFetch('/api/parametrizable/listar/todas/post', 
        { method: 'GET' });

/**
 * Ejecuta `POST /api/parametrizable/guardar/contenido/post` (cliente apiFetch; envía cuerpo).
 * Extraída de `PostsParametrizables.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param formDataToSend - Dato que forma parte del cuerpo/opciones de la petición. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postParametrizableGuardarContenidoPost = (formDataToSend: any) =>
    apiFetch('/api/parametrizable/guardar/contenido/post', {
        method: 'POST',
        body: formDataToSend,
      });
