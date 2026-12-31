/**
 * Reglas puras para pedir el PIN de supervisor en el POS: qué errores del servidor lo piden y qué texto mostrar.
 * Sin React ni HTTP: recibe el error ya lanzado por el cliente.
 * EN: Pure rules to prompt for the supervisor PIN at the POS.
 */

/** Operaciones del turno que pueden pedir supervisor. EN: Shift operations that may require a supervisor. */
export type OperacionSupervisor = 'APERTURA' | 'CIERRE';

/** Supervisor elegible que devuelve el servidor para la caja. EN: Eligible supervisor. */
export interface SupervisorCajaPos { id: string; nombre: string; tienePin: boolean }

const TEXTOS: Record<string, string> = {
  PIN_SUPERVISOR_INVALIDO: 'El PIN no es correcto. Tras 5 intentos fallidos se bloquea 15 minutos.',
  PIN_SUPERVISOR_BLOQUEADO: 'El PIN de ese supervisor está bloqueado por intentos fallidos. Elige otro supervisor o espera.',
  PIN_SUPERVISOR_NO_CONFIGURADO: 'Ese supervisor no tiene PIN: debe crearlo en «PIN de supervisores».',
  SUPERVISOR_NO_FACULTADO: 'Ese usuario no puede autorizar en esta caja. Elige otro supervisor.',
};

/** Código de negocio del error, si el cliente lo dejó. EN: Business code of the error, if any. */
export function codigoDeError(error: unknown): string {
  if (!error || typeof error !== 'object') return '';
  const codigo = (error as { codigo?: unknown }).codigo;
  return typeof codigo === 'string' ? codigo : '';
}

/** ¿Se resuelve eligiendo un supervisor y digitando su PIN? EN: Solved by a supervisor PIN? */
export function pideSupervisor(error: unknown): boolean {
  const codigo = codigoDeError(error);
  if (codigo === 'REQUIERE_SUPERVISOR' || codigo in TEXTOS) return true;
  // Respaldo: un 403 cuyo texto es el de la regla de caja (por ejemplo, si un intermediario o una versión anterior
  // del servidor no dejó el código) también abre el diálogo en lugar de quedarse en un aviso sin salida.
  if (!error || typeof error !== 'object') return false;
  const { status, message } = error as { status?: unknown; message?: unknown };
  return status === 403 && typeof message === 'string' && /requiere autorizaci[oó]n de supervisor/i.test(message);
}

/** Texto del diálogo según el error. EN: Dialog text for the error. */
export function mensajeSupervisor(error: unknown, operacion: OperacionSupervisor): string {
  const texto = TEXTOS[codigoDeError(error)];
  if (texto) return texto;
  const accion = { APERTURA: 'abrir el turno', CIERRE: 'cerrar el turno' }[operacion];
  return `La política de la caja exige autorización de supervisor para ${accion}. Elige quién autoriza y que digite su PIN, o pide autorización remota.`;
}

/**
 * Ruta de la pantalla donde el supervisor aprueba el link. Debe registrarse en BD (rutasSeguridad) con el componente
 * `AutorizarCajaRemota` y esta misma ruta. EN: Route of the remote approval screen (register it in the DB).
 */
export const RUTA_AUTORIZACION_REMOTA = '/admin/inventory/pos-comercio/autorizar-caja';

/** Link completo que se comparte con el supervisor. EN: Full link shared with the supervisor. */
export function linkAutorizacionRemota(origen: string, token: string): string {
  return `${origen}${RUTA_AUTORIZACION_REMOTA}?t=${encodeURIComponent(token)}`;
}

/** Estados de una solicitud remota. EN: Remote request states. */
export type EstadoSolicitudRemota = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA' | 'VENCIDA';

/** Solicitud remota tal como la ve la cajera. EN: Remote request as seen by the cashier. */
export interface SolicitudRemotaPos {
  id: string;
  estado: EstadoSolicitudRemota;
  venceEn: string;
  motivoRechazo?: string | null;
}

/** Token de 64 hex del link (lo demás se descarta). EN: 64-hex link token. */
export const tokenValido = (valor: string | null): string | null => (valor && /^[0-9a-f]{64}$/.test(valor) ? valor : null);
