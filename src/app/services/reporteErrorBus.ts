/**
 * Bus de eventos para errores de la API que el usuario puede reportar.
 * `apiFetch` emite aquí (500 y 409); `ReporteErrorModal` escucha. Evita dependencias circulares entre
 * la capa HTTP y la UI.
 * EN: Tiny event bus between the HTTP layer and the error report modal.
 */

export interface ErrorApiReportable {
  /** Endpoint que falló (sin query string). */
  endpoint: string;
  metodo: string;
  ambitoApi?: 'PUBLICA' | 'PRIVADA';
  status: number;
  /** Mensaje devuelto por el servidor. */
  mensajeServidor: string;
  /** Identificador de correlación con el log del servidor. */
  requestId: string;
  /** Módulo/componente afectado (opcional, lo informa el servicio). */
  modulo: string;
  /** Ruta del frontend donde ocurrió. */
  ruta: string;
}

const EVENTO = 'mabs:error-api-reportable';

/**
 * Estados HTTP que indican un problema de CONEXIÓN o de infraestructura, no un error de la aplicación:
 * 502 (puerta de enlace mala), 503 (servicio no disponible; el backend responde 503 cuando falla la conexión con la
 * base de datos o un servicio externo) y 504 (tiempo de espera agotado). Un fallo sin respuesta (status 0, red caída)
 * tampoco es reportable. Se le avisa al usuario de otra forma; no se le pide describir un "error".
 */
export const STATUS_DE_CONEXION: ReadonlySet<number> = new Set([502, 503, 504]);

/**
 * Estados HTTP que disparan el flujo de reporte: un 500 (y otros 5xx de la aplicación) abre el modal; 409 ofrece
 * "Reportar". Los fallos de conexión (0, 502, 503, 504) NO son errores reportables.
 */
export const esStatusReportable = (status: number): boolean => {
  if (STATUS_DE_CONEXION.has(status)) return false;
  return status >= 500 || status === 409;
};

/** Emite un error reportable. No hace nada fuera del navegador. */
export const emitirErrorApiReportable = (detalle: ErrorApiReportable): void => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ErrorApiReportable>(EVENTO, { detail: detalle }));
};

/** Suscribe un listener; devuelve la función para cancelar la suscripción. */
export const suscribirErrorApiReportable = (fn: (detalle: ErrorApiReportable) => void): (() => void) => {
  if (typeof window === 'undefined') return () => undefined;
  const handler = (e: Event) => fn((e as CustomEvent<ErrorApiReportable>).detail);
  window.addEventListener(EVENTO, handler);
  return () => window.removeEventListener(EVENTO, handler);
};
