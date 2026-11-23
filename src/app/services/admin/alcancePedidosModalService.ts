// Servicio HTTP de AlcancePedidosModal.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/carrito/admin/alcance-visualizacion` (cliente apiFetch).
 * Extraída de `AlcancePedidosModal.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCarritoAdminAlcanceVisualizacion = () =>
    apiFetch('/api/carrito/admin/alcance-visualizacion');

/**
 * Ejecuta `PUT /api/carrito/admin/alcance-visualizacion` (cliente apiFetch; envía cuerpo).
 * Extraída de `AlcancePedidosModal.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param seleccionados - Dato que forma parte del cuerpo/opciones de la petición. (string[])
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putCarritoAdminAlcanceVisualizacion = (seleccionados: string[]) =>
    apiFetch('/api/carrito/admin/alcance-visualizacion', { method: 'PUT', body: { tenantIds: seleccionados } });
