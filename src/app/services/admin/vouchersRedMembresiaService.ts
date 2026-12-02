// Servicio HTTP de VouchersRedMembresia.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/membresia/seguridad/facturas/mi-red?pagina=1&limite=100` (cliente apiFetch).
 * Extraída de `VouchersRedMembresia.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/facturas/mi-red?pagina=1&limite=100
 * Respuesta: { success, data }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: membresia/useVouchersRedMembresia
 */
export const getMembresiaSeguridadFacturasMiRed = () =>
    apiFetch('/api/membresia/seguridad/facturas/mi-red?pagina=1&limite=100', { method: 'GET' });
