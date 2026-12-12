// Servicio HTTP de SociedadesCorporativas.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/configuracion/listar/coporativo/sociedades` (cliente apiFetch; con sesión).
 * Extraída de `SociedadesCorporativas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfiguracionListarCoporativoSociedades = () =>
    apiFetch('/api/configuracion/listar/coporativo/sociedades', { method: 'GET', useAuth: true });

/**
 * Ejecuta `GET /api/configuracion/listar/usuario/sociedades` (cliente apiFetch; con sesión).
 * Extraída de `SociedadesCorporativas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfiguracionListarUsuarioSociedades = () =>
    apiFetch('/api/configuracion/listar/usuario/sociedades', { method: 'GET', useAuth: true });

/**
 * Ejecuta `GET URL calculada (editingId ? `/api/configuracion/parametrizacion/u…)` (cliente apiFetch; envía cuerpo, con sesión).
 * Extraída de `SociedadesCorporativas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param editingId - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (string)
 * @param form - Dato que forma parte del cuerpo/opciones de la petición. ({ nombre_sociedad, tipo_sociedad })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfiguracionParametrizacionUsuTiposociedad = (editingId: string, form: { nombre_sociedad: string; tipo_sociedad?: unknown }) =>
    apiFetch(editingId
          ? `/api/configuracion/parametrizacion/usu/tiposociedad/${editingId}`
          : '/api/configuracion/parametrizacion/usu/tiposociedad',
        {
          method: editingId ? 'PUT' : 'POST',
          body: {
            nombre_sociedad: form.nombre_sociedad.trim(),
            tipo_sociedad: form.tipo_sociedad,
          },
          useAuth: true,
        });

/**
 * Ejecuta `DELETE /api/configuracion/parametrizacion/usu/tiposociedad/{id}` (cliente apiFetch; con sesión).
 * Extraída de `SociedadesCorporativas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfiguracionParametrizacionUsuTiposociedad = (id: string) =>
    apiFetch(`/api/configuracion/parametrizacion/usu/tiposociedad/${id}`, {
        method: 'DELETE',
        useAuth: true,
      });
