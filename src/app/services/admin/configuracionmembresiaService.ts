/**
 * @module
 * Adaptador HTTP de la parametrizacion de membresias.
 * Conserva rutas, metodos y cuerpos; adapta las variantes legacy del catalogo de pagos.
 * Los casos de uso y sus validaciones viven en membresiaConfiguracionService.
 */
import { normalizarTipoPago, type TipoPagoOption } from './membresiaEdicionService';
// Servicio HTTP de Configuracionmembresia.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { MONEDAS_LIST_URL, MEMBRESIA_PRECIO_LIST_URL, MEMBRESIA_OPCIONES_PAGO_URL, MEMBRESIA_VIGENCIAS_URL, membresiaPrecioEliminarPath, membresiaPrecioUpdatePath, MEMBRESIA_PRECIO_CREATE_URL } from './parametrizacionMembresiaApi';
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET URL calculada (MONEDAS_LIST_URL)` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/monedas/seguridad/listar/monedas
 * Respuesta: { ok, total, monedas[] }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getApi = () =>
    apiFetch(MONEDAS_LIST_URL, { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (MEMBRESIA_PRECIO_LIST_URL)` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/crear/parametrizacion/membresia
 * Respuesta: { success, total, data[] }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getApi2 = () =>
    apiFetch(MEMBRESIA_PRECIO_LIST_URL, { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (MEMBRESIA_OPCIONES_PAGO_URL)` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/parametrizacion/membresia/opciones-pago
 * Respuesta: { ok, data: { tiposPago, metodosPago } }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getApi3 = () =>
    apiFetch(MEMBRESIA_OPCIONES_PAGO_URL, { method: 'GET' });

/**
 * Ejecuta `GET {MEMBRESIA_VIGENCIAS_URL}?soloActivas=true` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/parametrizacion/membresia/vigencias?soloActivas=true
 * Respuesta: { success, total, data[] }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getApi4 = () =>
    apiFetch(`${MEMBRESIA_VIGENCIAS_URL}?soloActivas=true`, { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (editando ? `${MEMBRESIA_VIGENCIAS_URL}/${vigencia…)` (cliente apiFetch; envía cuerpo).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param editando - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (boolean)
 * @param vigenciaEditandoId - Valor que se inserta en la ruta o en la query de la URL. (null | string)
 * @param vigenciaDraft - Dato que forma parte del cuerpo/opciones de la petición. ({ nombre, tipo, valor, unidad })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/membresia/seguridad/parametrizacion/membresia/vigencias o PUT .../vigencias/{id}
 * Respuesta: { success, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getApi5 = (editando: boolean, vigenciaEditandoId: null | string, vigenciaDraft: { nombre?: unknown; tipo?: unknown; valor?: unknown; unidad?: unknown }) =>
    apiFetch(editando ? `${MEMBRESIA_VIGENCIAS_URL}/${vigenciaEditandoId}` : MEMBRESIA_VIGENCIAS_URL, { method: editando ? 'PUT' : 'POST', body: {
            nombre: vigenciaDraft.nombre,
            tipo: vigenciaDraft.tipo,
            valor: vigenciaDraft.tipo === 'CON_LIMITE' ? Number(vigenciaDraft.valor) : null,
            unidad: vigenciaDraft.tipo === 'CON_LIMITE' ? vigenciaDraft.unidad : null,
        }});

/**
 * Ejecuta `DELETE {MEMBRESIA_VIGENCIAS_URL}/{v.id}` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param v - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: DELETE /api/membresia/seguridad/parametrizacion/membresia/vigencias/{id}
 * Respuesta: { success, msg, data: { eliminada, desactivada } }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const deleteApi = (v: { id?: string | number | null }) =>
    apiFetch(`${MEMBRESIA_VIGENCIAS_URL}/${v.id}`, { method: 'DELETE' });

/**
 * Ejecuta `GET /api/membresia/seguridad/aprobacion-efectivo/opciones` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/aprobacion-efectivo/opciones
 * Respuesta: { data: { referidores, politicas } }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getMembresiaSeguridadAprobacionEfectivoOpciones = () =>
    apiFetch('/api/membresia/seguridad/aprobacion-efectivo/opciones', { method: 'GET' });

/**
 * Ejecuta `GET URL calculada (codigo ? `/api/membresia/seguridad/parametrizacio…)` (cliente apiFetch; envía cuerpo).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param codigo - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. (string)
 * @param tipoPagoDraft - Dato que forma parte del cuerpo/opciones de la petición. ({ nombre, descripcion, duracionHoras, estado })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/membresia/seguridad/parametrizacion/tipos-pago o PUT .../tipos-pago/{codigo}
 * Respuesta: { ok, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getMembresiaSeguridadParametrizacionTiposPago = (codigo: string, tipoPagoDraft: { nombre: string; descripcion?: string | null; duracionHoras?: unknown; estado?: unknown }) =>
    apiFetch(codigo
                    ? `/api/membresia/seguridad/parametrizacion/tipos-pago/${encodeURIComponent(codigo)}`
                    : '/api/membresia/seguridad/parametrizacion/tipos-pago',
                {
                    method: codigo ? 'PUT' : 'POST',
                    body: {
                        codigo: codigo || undefined,
                        nombre: tipoPagoDraft.nombre.trim(),
                        descripcion: tipoPagoDraft.descripcion?.trim() || '',
                        duracionHoras: tipoPagoDraft.duracionHoras || null,
                        estado: tipoPagoDraft.estado !== false,
                    },
                });

/**
 * Ejecuta `DELETE /api/membresia/seguridad/parametrizacion/tipos-pago/{tipo.codigo}` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param tipo - Valor que se inserta en la ruta o en la query de la URL. ({ codigo })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: DELETE /api/membresia/seguridad/parametrizacion/tipos-pago/{codigo}
 * Respuesta: { ok, msg, data: { codigo } }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const deleteMembresiaSeguridadParametrizacionTiposPago = (tipo: { codigo: string }) =>
    apiFetch(`/api/membresia/seguridad/parametrizacion/tipos-pago/${encodeURIComponent(tipo.codigo)}`, {
                method: 'DELETE',
            });

/**
 * Ejecuta `DELETE URL calculada (membresiaPrecioEliminarPath(m.id))` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param m - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: DELETE /api/membresia/seguridad/eliminar/parametrizacion/membresia/{id}
 * Respuesta: { success, msg }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const deleteApi2 = (m: { id: string }) =>
    apiFetch(membresiaPrecioEliminarPath(m.id), { method: 'DELETE' });

/**
 * Ejecuta `PUT URL calculada (membresiaPrecioUpdatePath(m.id))` (cliente apiFetch; envía cuerpo).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param m - Se inserta en la URL y también forma parte de las opciones/cuerpo de la petición. ({ id, esPrecioDefault })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: PUT /api/membresia/seguridad/crear/parametrizacion/membresia/{id} (solo esPrecioDefault)
 * Respuesta: { success, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const putApi = (m: { id: string; esPrecioDefault?: unknown }) =>
    apiFetch(membresiaPrecioUpdatePath(m.id), {
                method: 'PUT', body: { esPrecioDefault: !m.esPrecioDefault },
            });

/**
 * Ejecuta `GET URL calculada (membresiaPrecioUpdatePath(m.id))` (cliente apiFetch).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param m - Valor que se inserta en la ruta o en la query de la URL. ({ id })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/crear/parametrizacion/membresia/{id}
 * Respuesta: { success, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const getApi6 = (m: { id: string }) =>
    apiFetch(membresiaPrecioUpdatePath(m.id), { method: 'GET' });

/**
 * Ejecuta `POST /api/membresia/seguridad/crear/crearmembresia/{token}` (cliente apiFetch; envía cuerpo).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param token - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param formCrear - Dato que forma parte del cuerpo/opciones de la petición. ({ emailInvitado, pagoEfectivoRecibido })
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/membresia/seguridad/crear/crearmembresia/{token}
 * Respuesta: respuesta de la compra
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia (via membresiaConfiguracionService#crearCompraMembresia)
 */
export const postMembresiaSeguridadCrearCrearmembresia = (token: string, formCrear: { emailInvitado: string; pagoEfectivoRecibido?: unknown }) =>
    apiFetch(`/api/membresia/seguridad/crear/crearmembresia/${token}`, {
                method: 'POST',
                body: {
                    emailInvitado: formCrear.emailInvitado.trim(),
                    pagoEfectivoRecibido: formCrear.pagoEfectivoRecibido,
                },
            });

/**
 * Confirma un pago en efectivo; exige sesion y la accion membership.cash.approve.
 * Endpoint: POST /api/membresia/seguridad/aprobacion-efectivo
 * Usado por: useConfiguracionMembresia (via membresiaConfiguracionService#crearCompraMembresia)
 */
export const postMembresiaSeguridadAprobacionEfectivo = (emailInvitado: string) =>
    apiFetch('/api/membresia/seguridad/aprobacion-efectivo', {
        method: 'POST',
        body: { emailInvitado: emailInvitado.trim() },
    });

/**
 * Ejecuta `POST URL calculada (MEMBRESIA_PRECIO_CREATE_URL)` (cliente apiFetch; envía cuerpo).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/membresia/seguridad/crear/parametrizacion/membresia/moneda
 * Respuesta: 201 { success, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const postApi = (body: unknown) =>
    apiFetch(MEMBRESIA_PRECIO_CREATE_URL, {
                method: 'POST',
                body,
            });

/**
 * Ejecuta `PUT URL calculada (membresiaPrecioUpdatePath(editandoId))` (cliente apiFetch; envía cuerpo).
 * Extraída de `Configuracionmembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param editandoId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param body - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: PUT /api/membresia/seguridad/crear/parametrizacion/membresia/{id}
 * Respuesta: { success, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const putApi2 = (editandoId: string, body: unknown) =>
    apiFetch(membresiaPrecioUpdatePath(editandoId), {
                method: 'PUT',
                body,
            });


/**
 * Normaliza las variantes legacy del cat?logo de pagos para los consumidores.
 * Endpoint: GET /api/membresia/seguridad/parametrizacion/membresia/opciones-pago
 * Respuesta: { tiposPago normalizados, metodosPago }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const cargarOpcionesPagoMembresia = async () => {
    const res = await getApi3();
    const data = res?.data ?? res ?? {};
    const tiposRaw = Array.isArray(data) ? data : (data.tiposPago ?? data.tipos ?? data.items ?? []);
    return {
        tiposPago: (Array.isArray(tiposRaw) ? tiposRaw : [])
            .map(normalizarTipoPago)
            .filter((tipo): tipo is TipoPagoOption => tipo !== null),
        metodosPago: Array.isArray(data.metodosPago) ? data.metodosPago : [],
    };
};
