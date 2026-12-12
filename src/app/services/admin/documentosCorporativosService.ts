// Servicio HTTP de DocumentosCorporativos.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/parametrizacion/listar/documentos/coporativa` (cliente apiFetch).
 * Extraída de `DocumentosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionListarDocumentosCoporativa = () =>
    apiFetch('/api/config/parametrizacion/listar/documentos/coporativa', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/parametrizacion/listar/documentos/coporativa/{id}` (cliente apiFetch).
 * Extraída de `DocumentosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionListarDocumentosCoporativa2 = (id: string) =>
    apiFetch(`/api/config/parametrizacion/listar/documentos/coporativa/${id}`, { method: 'GET' });

/**
 * Ejecuta `POST /api/config/parametrizacion/guardar/cerficados/coporativa` (cliente apiFetch; envía cuerpo).
 * Extraída de `DocumentosCorporativos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param formData - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfigParametrizacionGuardarCerficadosCoporativa = (formData: unknown) =>
    apiFetch('/api/config/parametrizacion/guardar/cerficados/coporativa', {
        method: 'POST',
        body: formData,
      });
