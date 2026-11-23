// Servicio HTTP de DatosFacturacionInvitadoModal.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetchPublic } from '@/app/services/api';

/**
 * Ejecuta `GET /api/carrito/catalogos/facturacion` (endpoint público, sin sesión).
 * Extraída de `DatosFacturacionInvitadoModal.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getCarritoCatalogosFacturacion = () =>
    apiFetchPublic('/api/carrito/catalogos/facturacion', { method: 'GET' });
