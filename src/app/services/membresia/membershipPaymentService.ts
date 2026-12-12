// Servicio HTTP de MembershipPayment.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch, axiosClient } from '@/app/services/api';

/**
 * Inicia compra autenticada o de invitado con el payload y las cabeceras preparados por el flujo.
 * Devuelve status/data sin rechazar estados HTTP; propaga fallos de transporte.
 */
export const iniciarCompraMembresia = (
    compraConSesion: boolean,
    token: string,
    body: Record<string, unknown>,
    headers: Record<string, string>,
) => {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
    return axiosClient.post(
        `${API_BASE_URL}/membresia/seguridad/crear/${compraConSesion ? 'mi-membresia' : 'crearmembresia'}/${token}`,
        body,
        { headers, validateStatus: () => true },
    );
};

/**
 * Ejecuta `POST /api/membresia/seguridad/cancelar/enlace-pago` (cliente apiFetch; con sesión, no cierra sesión en 401, cabeceras propias, envía cuerpo).
 * Extraída de `MembershipPayment.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param headers - Cabeceras HTTP adicionales de la petición. (Record<string, string> | undefined)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: POST /api/membresia/seguridad/cancelar/enlace-pago
 * Respuesta: { success, msg, data }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: pages/membresia/hooks/useMembershipPayment
 */
export const postMembresiaSeguridadCancelarEnlacePago = (headers: Record<string, string> | undefined) =>
    apiFetch('/api/membresia/seguridad/cancelar/enlace-pago', {
                method: 'POST',
                useAuth: true,
                logoutOn401: false,
                headers,
                body: {},
            });

/**
 * Ejecuta `GET /api/membresia/seguridad/listar/parametrizacion/membresia/referido?ref={token}{searchParams.get('membresiaOrig…}` (cliente apiFetch; con sesión, no cierra sesión en 401, cabeceras propias).
 * Extraída de `MembershipPayment.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param token - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param searchParams - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams)
 * @param headers - Cabeceras HTTP adicionales de la petición. (Record<string, string> | undefined)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/listar/parametrizacion/membresia/referido?ref=...
 * Respuesta: { success, total, data[] }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: pages/membresia/hooks/useMembershipPayment
 */
export const getSeguridadListarParametrizacionMembresiaReferido = (token: string, searchParams: URLSearchParams, headers: Record<string, string> | undefined) =>
    apiFetch(`/api/membresia/seguridad/listar/parametrizacion/membresia/referido?ref=${encodeURIComponent(token)}${searchParams.get('membresiaOrigenId') ? '&membresiaOrigenId=' + encodeURIComponent(searchParams.get('membresiaOrigenId')!) : ''}`,
                    {
                        method: 'GET',
                        useAuth: false,
                        logoutOn401: false,
                        headers,
                    });

/**
 * Consulta el estado actual del pago de una membresía por su referencia (no lanza por estado HTTP).
 * Endpoint: GET /api/membresia/seguridad/consultar/estado/{referencia}
 * Respuesta: respuesta axios { status, data }
 * Errores: no lanza por status; si por fallo de red. Cache: NO EXISTE.
 * Usado por: pages/membresia/hooks/useMembershipPayment (sondeo y refresco manual)
 */
export const consultarEstadoPagoMembresia = (referencia: string | null | undefined, headers: Record<string, string> | undefined) => {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
    return axiosClient.get(
        `${API_BASE_URL}/membresia/seguridad/consultar/estado/${referencia}`,
        { headers, validateStatus: () => true },
    );
};
