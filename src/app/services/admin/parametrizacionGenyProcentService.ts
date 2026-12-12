// Servicio HTTP de ParametrizacionGenyProcent.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';
import { adminEntityIdForPath } from '@/app/utils/adminEntityId';

/**
 * Ejecuta `GET /api/referido/listar/comisiones{qs.toString() ? `?${qs}` : ''}` (cliente apiFetch).
 * Extraída de `ParametrizacionGenyProcent.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param qs - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getReferidoListarComisiones = (qs: { toString(): string }) =>
    apiFetch(`/api/referido/listar/comisiones${qs.toString() ? `?${qs}` : ''}`, { method: 'GET' });

/**
 * Ejecuta `POST /api/referido/comisiones` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionGenyProcent.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param niveles - Dato que forma parte del cuerpo/opciones de la petición. (lista de niveles existentes)
 * @param esRaiz - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 * @param pct - Dato que forma parte del cuerpo/opciones de la petición. (number)
 * @param alcanceBody - Dato que forma parte del cuerpo/opciones de la petición. (objeto abierto)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postReferidoComisiones = (niveles: readonly unknown[], esRaiz: boolean, pct: number, alcanceBody: Record<string, unknown> | undefined) =>
    apiFetch('/api/referido/comisiones', {
                method: 'POST',
                body: {
                    NombreLevel: `Gen${niveles.length}`,
                    ...(esRaiz ? {} : { porcentaje: pct / 100 }), // al backend va como decimal: 0.25 = 25%
                    ...alcanceBody,
                },
            });

/**
 * Ejecuta `POST /api/referido/comisiones/personalizar` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionGenyProcent.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param alcanceBody - Dato que forma parte del cuerpo/opciones de la petición. (objeto abierto)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postReferidoComisionesPersonalizar = (alcanceBody: unknown) =>
    apiFetch('/api/referido/comisiones/personalizar', { method: 'POST', body: alcanceBody });

/**
 * Ejecuta `POST /api/referido/comisiones/importar` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionGenyProcent.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param importPendiente - Dato que forma parte del cuerpo/opciones de la petición. ({ filas })
 * @param destinoBody - Dato que forma parte del cuerpo/opciones de la petición. (objeto abierto)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postReferidoComisionesImportar = (importPendiente: { filas: unknown }, destinoBody: Record<string, unknown> | undefined) =>
    apiFetch('/api/referido/comisiones/importar', {
                method: 'POST',
                body: { niveles: importPendiente.filas, ...destinoBody },
            });

/**
 * Ejecuta `PUT /api/referido/comisiones/{editandoId}` (cliente apiFetch; envía cuerpo).
 * Extraída de `ParametrizacionGenyProcent.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param editandoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param formEditar - Dato que forma parte del cuerpo/opciones de la petición. ({ NombreLevel })
 * @param pct - Dato que forma parte del cuerpo/opciones de la petición. (number)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putReferidoComisiones = (editandoId: string, formEditar: { NombreLevel: string }, pct: number) =>
    apiFetch(`/api/referido/comisiones/${adminEntityIdForPath(editandoId)}`, {
                method: 'PUT',
                body: {
                    NombreLevel: formEditar.NombreLevel.trim(),
                    porcentaje: pct / 100, // back to decimal for backend
                },
            });

/**
 * Ejecuta `DELETE /api/referido/comisiones/{id}` (cliente apiFetch).
 * Extraída de `ParametrizacionGenyProcent.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteReferidoComisiones = (id: string) =>
    apiFetch(`/api/referido/comisiones/${adminEntityIdForPath(id)}`, { method: 'DELETE' });
