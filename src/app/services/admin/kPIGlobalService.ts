// Servicio HTTP de KPIGlobal.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/membresia/seguridad/listar/membresia/usuario` (cliente apiFetch).
 * Extraída de `KPIGlobal.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/listar/membresia/usuario
 * Respuesta: { success, data: { kpis, charts } }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: membresia/useKpiGlobalMembresia
 */
export const getMembresiaSeguridadListarMembresiaUsuario = () =>
    apiFetch('/api/membresia/seguridad/listar/membresia/usuario', { method: 'GET' });
