// Servicio HTTP de AuditoriaPagosMembresiaDialog.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

const AUDITORIA_PAGOS_URL = '/api/membresia/seguridad/auditoria/pagos';

/**
 * Ejecuta `GET {AUDITORIA_PAGOS_URL}?{params.toString()}` (cliente apiFetch).
 * Extraída de `AuditoriaPagosMembresiaDialog.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param params - Valor que se inserta en la ruta o en la query de la URL. (URLSearchParams o similar)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 * Endpoint: GET /api/membresia/seguridad/auditoria/pagos
 * Respuesta: { success, filas, total, porEstado, porOrigen }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: membresia/useAuditoriaPagosMembresia
 */
export const getApi = (params: { toString(): string }) =>
    apiFetch(`${AUDITORIA_PAGOS_URL}?${params.toString()}`, { method: 'GET' });
