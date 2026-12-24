/**
 * Diagnóstico de redirecciones y rechazos 403: cada punto del front que saca al usuario de su pantalla (o recibe un
 * 403) registra aquí el motivo. Solo vive en memoria de la pestaña: no usa localStorage, sessionStorage ni cookies
 * (una cookie viajaría al servidor en cada petición). Una recarga completa de la página lo borra.
 *
 * Para consultarlo desde la consola del navegador (el resultado de una expresión no pasa por `consolaPrivada`):
 *   mabsDiagnostico.ultimaRedireccion()
 *   mabsDiagnostico.ultimo403()
 *   mabsDiagnostico.datos()   // bypass de herencia y conteos del cálculo de rutas autorizadas
 */
export interface MotivoRedireccion {
  origen: string;
  detalle?: Record<string, unknown>;
  desde: string;
  hacia?: string;
  hora: string;
}

let ultimaRedireccion: MotivoRedireccion | null = null;
let ultimoRechazo403: Record<string, unknown> | null = null;
const datosDiagnostico: Record<string, unknown> = {};

/** Guarda en memoria un dato puntual del cálculo de rutas (bypass, conteos) para leerlo con `mabsDiagnostico.datos()`. */
export const registrarDatoDiagnostico = (clave: string, valor: unknown): void => {
  datosDiagnostico[clave] = valor;
};

/** Guarda en memoria el último 403 (endpoint, método y cuerpo de la respuesta) para diagnóstico. */
export const registrarRechazo403 = (detalle: Record<string, unknown>): void => {
  ultimoRechazo403 = { hora: new Date().toISOString(), ...detalle };
};

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'mabsDiagnostico', {
    value: {
      ultimaRedireccion: () => ultimaRedireccion,
      ultimo403: () => ultimoRechazo403,
      datos: () => ({ ...datosDiagnostico }),
    },
    configurable: true,
  });
}

export const registrarRedireccion = (
  origen: string,
  detalle: Record<string, unknown> = {},
  hacia?: string,
): void => {
  const motivo: MotivoRedireccion = {
    origen,
    detalle,
    desde: typeof window !== 'undefined' ? window.location.pathname : '',
    hacia,
    hora: new Date().toISOString(),
  };
  // Sin salida en consola: `consolaPrivada` ocultaría el detalle. Se conserva en memoria (ver arriba).
  ultimaRedireccion = motivo;
};

/** Ya no imprime en consola; se conserva porque otros módulos lo invocan. */
export const reportarRedireccionPrevia = (): void => {};
