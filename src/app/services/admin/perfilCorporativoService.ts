// Servicio HTTP de PerfilCorporativo.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';

/**
 * Ejecuta `GET /api/config/listar/represente/empresarial` (cliente apiFetch).
 * Extraída de `PerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigListarRepresenteEmpresarial = () =>
    apiFetch('/api/config/listar/represente/empresarial', { method: 'GET' });

/**
 * Ejecuta `GET /api/configuracion/listar/usuario/sociedades` (cliente apiFetch).
 * Extraída de `PerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfiguracionListarUsuarioSociedades = () =>
    apiFetch('/api/configuracion/listar/usuario/sociedades', { method: 'GET' });

/**
 * Ejecuta `GET /api/config/parametrizacion/direccion/coporativa` (cliente apiFetch).
 * Extraída de `PerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfigParametrizacionDireccionCoporativa = () =>
    apiFetch('/api/config/parametrizacion/direccion/coporativa', { method: 'GET' });

/**
 * Ejecuta `GET /api/configuracion/listar/user/coporativo/perfil/publico` (cliente apiFetch; no cierra sesión en 401).
 * Extraída de `PerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getListarUserCoporativoPerfilPublico = () =>
    apiFetch('/api/configuracion/listar/user/coporativo/perfil/publico', {
            method: 'GET',
            logoutOn401: false,
        });

/**
 * Ejecuta `POST /api/configuracion/parametrizacion/corporativo/perfil` (cliente apiFetch; envía cuerpo).
 * Extraída de `PerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfiguracionParametrizacionCorporativoPerfil = (payload: unknown) =>
    apiFetch('/api/configuracion/parametrizacion/corporativo/perfil', {
                method: 'POST',
                body: payload,
            });

/**
 * Ejecuta `PUT /api/configuracion/parametrizacion/actualizar/corporativo/perfil/{perfilId}` (cliente apiFetch; envía cuerpo).
 * Extraída de `PerfilCorporativo.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param perfilId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param updateForm - Dato que forma parte del cuerpo/opciones de la petición. (objeto abierto)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfiguracionParametrizacionActualizarCorporativoPerfil = (perfilId: string, updateForm: { represeLegaEmpresa?: unknown; tipo_sociedad?: unknown; [campo: string]: unknown }) =>
    apiFetch(`/api/configuracion/parametrizacion/actualizar/corporativo/perfil/${perfilId}`, {
                method: 'PUT',
                body: {
                    ...updateForm,
                    represeLegaEmpresa: resolveApiEntityId(updateForm.represeLegaEmpresa),
                    tipo_sociedad: resolveApiEntityId(updateForm.tipo_sociedad),
                    direccion_empresa_relacion: resolveApiEntityId(updateForm.direccion_empresa_relacion),
                },
            });
