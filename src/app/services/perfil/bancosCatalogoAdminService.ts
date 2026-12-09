// Servicio HTTP de BancosCatalogoAdmin.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET {API_BASE_URL}/perfil/seguridad/listar/bancos-colombia` (cliente apiFetch).
 * Extraída de `BancosCatalogoAdmin.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getPerfilSeguridadListarBancosColombia = (API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api') =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/bancos-colombia`, {
                method: 'GET',
            });

/**
 * Ejecuta `POST {API_BASE_URL}/perfil/seguridad/sincronizacion/bancos-colombia` (cliente apiFetch).
 * Extraída de `BancosCatalogoAdmin.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param API_BASE_URL - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postPerfilSeguridadSincronizacionBancosColombia = (API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api') =>
    apiFetch(`${API_BASE_URL}/perfil/seguridad/sincronizacion/bancos-colombia`, {
                method: 'POST',
            });
