/**
 * @module
 * Servicio de consulta del alcance del actor para el panel de comisiones.
 * Resuelve la visibilidad del buscador sin manejar estado ni notificaciones de la interfaz.
 */
// Servicio HTTP de Comisiones.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/config/global/creacion/usu/tenant/global/selects` (cliente apiFetch).
 * Extraída de `Comisiones.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCreacionUsuTenantGlobalSelects = () =>
    apiFetch('/api/config/global/creacion/usu/tenant/global/selects', { method: 'GET' });


/** La visibilidad del buscador se resuelve a partir del alcance del actor. */
export async function puedeBuscarComisiones() {
    const response = await getCreacionUsuTenantGlobalSelects();
    const actor = response?.data?.actor ?? {};
    return Boolean(actor.tenantSuperAdminId) || (Boolean(actor.tenantGlobalId) && !actor.tenantCorporativoId);
}
