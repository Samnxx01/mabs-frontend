// Servicio HTTP de MembershipDashboard.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/referido/listarMiMembresia` (cliente apiFetch).
 * Extraída de `MembershipDashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getReferidoListarMiMembresia = () =>
    apiFetch('/api/referido/listarMiMembresia', { method: 'GET' });

/**
 * Ejecuta `POST /api/referido/membresias/{referido.relacionId}/enviar-renovacion` (cliente apiFetch).
 * Extraída de `MembershipDashboard.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param referido - Valor que se inserta en la ruta o en la query de la URL. (any)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postReferidoMembresiasEnviarRenovacion = (referido: any) =>
    apiFetch(`/api/referido/membresias/${encodeURIComponent(referido.relacionId)}/enviar-renovacion`,
                { method: 'POST' });
