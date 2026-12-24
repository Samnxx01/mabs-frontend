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
  // Se imprime con console.warn (la compilación de producción elimina console.log) y se guarda en sessionStorage.
  console.warn('[Redirección] ' + origen, { desde: motivo.desde, hacia, ...detalle });
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(motivo));
  } catch {
    /* sessionStorage no disponible: no hay nada más que hacer */
  }
};

/** Ya no imprime en consola; se conserva porque otros módulos lo invocan. */
export const reportarRedireccionPrevia = (): void => {};
