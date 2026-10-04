/**
 * Diagnóstico de redirecciones: cada punto del front que saca al usuario de su pantalla registra aquí
 * el motivo. Se guarda en sessionStorage porque algunas redirecciones recargan la página (window.location)
 * y la consola se limpiaría.
 *
 * Para consultar el último motivo desde la consola del navegador:
 *   JSON.parse(sessionStorage.getItem('mabs_ultima_redireccion'))
 */
const CLAVE = 'mabs_ultima_redireccion';

export interface MotivoRedireccion {
  origen: string;
  detalle?: Record<string, unknown>;
  desde: string;
  hacia?: string;
  hora: string;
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
  console.warn('[MABS][REDIRECCION]', motivo);
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(motivo));
  } catch {
    /* sessionStorage no disponible: el log de consola es suficiente */
  }
};

/** Muestra en consola la última redirección registrada antes de una recarga de página, si la hubo. */
export const reportarRedireccionPrevia = (): void => {
  try {
    const guardada = sessionStorage.getItem(CLAVE);
    if (guardada) console.info('[MABS][REDIRECCION] Última redirección registrada:', JSON.parse(guardada));
  } catch {
    /* sin datos previos */
  }
};
