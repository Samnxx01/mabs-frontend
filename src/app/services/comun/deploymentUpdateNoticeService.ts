// Servicio HTTP de DeploymentUpdateNotice.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.


/**
 * Ejecuta `GET /version.json?t={Date.now()}` (fetch nativo; cabeceras propias).
 * Extraída de `DeploymentUpdateNotice.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getVersionJson = () =>
    fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });


/**
 * Ejecuta `GET /api/health/vivo`: disponibilidad y versión desplegada del backend, sin consultar dependencias.
 *
 * @returns Promesa con la respuesta del servidor.
 */
export const getBackendVivo = () =>
    fetch(`${import.meta.env.VITE_API_BASE_URL ?? '/api'}/health/vivo?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
