// Servicio HTTP de GestionReferidos.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET {API_BASE_URL}/referido/listarSaldoRefere` (cliente apiFetch).
 * Extraída de `GestionReferidos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getReferidoListarSaldoRefere = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/referido/listarSaldoRefere`, {
                method: 'GET'
            });

/**
 * Ejecuta `GET {API_BASE_URL}/registro/listarRegistro` (cliente apiFetch).
 * Extraída de `GestionReferidos.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getRegistroListarRegistro = (API_BASE_URL: string) =>
    apiFetch(`${API_BASE_URL}/registro/listarRegistro`, {
                method: 'GET'
            });
