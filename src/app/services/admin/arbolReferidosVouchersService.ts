// Servicio HTTP de ArbolReferidosVouchers.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/membresia/seguridad/referidos/mi-red` (cliente apiFetch).
 * Extraída de `ArbolReferidosVouchers.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/referidos/mi-red
 * Respuesta: { success, data }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: membresia/useArbolReferidosVouchers
 */
export const getMembresiaSeguridadReferidosMiRed = async (desdePerfil = false, pagina = 1, limite = 10) => {
    const query = new URLSearchParams({ pagina: String(pagina), limite: String(limite) });
    if (desdePerfil) {
        const response = await apiFetch(`/api/membresia/seguridad/mi-membresia?incluirRed=true&${query}`, { method: 'GET' });
        const red = response?.data?.redReferidos;
        return { ...response, data: red ? { ...red, referidor: response?.data?.referidor } : null };
    }
    return apiFetch(`/api/membresia/seguridad/referidos/mi-red?${query}`, { method: 'GET' });
};
