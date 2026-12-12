// Servicio HTTP de PaletaRutasPage.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `POST /api/config/parametrizacion/guardar/logos/coporativa` (cliente apiFetch; envía cuerpo).
 * Extraída de `PaletaRutasPage.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param formData - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfigParametrizacionGuardarLogosCoporativa = (formData: unknown) =>
    apiFetch('/api/config/parametrizacion/guardar/logos/coporativa', {
                method: 'POST',
                body: formData
            });
