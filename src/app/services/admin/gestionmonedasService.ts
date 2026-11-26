/**
 * @module
 * Servicio de monedas: transporte HTTP, normalizacion de catalogos y resumen de estados.
 * Las actualizaciones de listas son inmutables; el hook decide cuando aplicarlas a React.
 */
// Servicio HTTP de Gestionmonedas.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { MONEDAS_LIST_URL, monedaActualizarPath } from './parametrizacionMembresiaApi';
import { apiFetch } from '@/app/services/api';
import { normalizeMonedaFromApi, type MonedaApiRow, type MonedaRow } from './parametrizacionMembresiaApi';

/**
 * Normaliza las monedas del servidor; null indica que la respuesta no traia catalogo.
 * Endpoint: GET /api/monedas/seguridad/listar/monedas
 * Respuesta: filas normalizadas o null
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useGestionMonedas, useZonaCriticaMembresia
 */
export async function listarMonedasNormalizadas() {
    const data = await getApi();
    if (!data?.monedas) return null;
    return (data.monedas as MonedaApiRow[]).map(normalizeMonedaFromApi)
        .filter((m): m is MonedaRow => m !== null);
}

/**
 * Inicializa monedas base y devuelve el mensaje con el detalle informado por el servidor.
 * Endpoint: POST /api/monedas/seguridad/crear/moneda
 * Respuesta: mensaje con el detalle
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useGestionMonedas
 */
export async function inicializarMonedasBase() {
    const data = await postMonedasSeguridadCrearMoneda();
    const detalle = Array.isArray(data?.detalle)
        ? data.detalle.map((d: { moneda: string; estado: string }) => `${d.moneda}: ${d.estado}`).join('  ·  ')
        : '';
    return [data?.msg || 'Proceso completado.', detalle].filter(Boolean).join(' — ');
}

/** Cuenta estados independientes de sistema, inventario y Wompi. */
export function resumenMonedas(monedas: MonedaRow[]) {
    return {
        activas: monedas.filter(m => m.estadoMoneda).length,
        activasInventory: monedas.filter(m => m.activosInventory === true).length,
        activasWompi: monedas.filter(m => m.activoWompi === true).length,
    };
}

export type CampoEstadoMoneda = 'estadoMoneda' | 'activosInventory' | 'activoWompi';

/** Devuelve una lista con un solo campo actualizado en la moneda indicada, sin mutar la entrada. */
export function actualizarEstadoMonedaEnLista(monedas: MonedaRow[], id: string, campo: CampoEstadoMoneda, estado: boolean) {
    return monedas.map(m => m.id === id ? { ...m, [campo]: estado } : m);
}

/**
 * Ejecuta `GET URL calculada (MONEDAS_LIST_URL)` (cliente apiFetch).
 * Extraída de `Gestionmonedas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/monedas/seguridad/listar/monedas
 * Respuesta: { ok, total, monedas[] }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useGestionMonedas (via listarMonedasNormalizadas)
 */
export const getApi = () =>
    apiFetch(MONEDAS_LIST_URL, { method: 'GET' });

/**
 * Ejecuta `POST /api/monedas/seguridad/crear/moneda` (cliente apiFetch).
 * Extraída de `Gestionmonedas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/monedas/seguridad/crear/moneda
 * Respuesta: { ok, msg, creadoPor, detalle[] }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useGestionMonedas (via inicializarMonedasBase)
 */
export const postMonedasSeguridadCrearMoneda = () =>
    apiFetch('/api/monedas/seguridad/crear/moneda', { method: 'POST' });

/**
 * Ejecuta `PUT URL calculada (monedaActualizarPath(id))` (cliente apiFetch; envía cuerpo).
 * Extraída de `Gestionmonedas.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param id - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param campo - Dato que forma parte del cuerpo/opciones de la petición. (string)
 * @param estadoActual - Dato que forma parte del cuerpo/opciones de la petición. (boolean)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: PUT /api/monedas/seguridad/actualizar/{id}
 * Respuesta: { ok, msg, monedaActu }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useGestionMonedas
 */
export const putApi = (id: string, campo: string, estadoActual: boolean) =>
    apiFetch(monedaActualizarPath(id), {
                method: 'PUT',
                body: { [campo]: !estadoActual },
            });
