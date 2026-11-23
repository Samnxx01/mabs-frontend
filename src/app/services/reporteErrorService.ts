import { apiFetch } from './api';

/** Endpoint de reportes: apiFetch NO debe volver a emitir el modal si este mismo endpoint falla. */
export const ENDPOINT_REPORTES_ERROR = '/api/reportes-error';

export interface EnviarReporteErrorInput {
  descripcionUsuario: string;
  severidad?: 'BAJA' | 'MEDIA' | 'ALTA';
  modulo?: string;
  ruta?: string;
  endpoint?: string;
  metodo?: string;
  status?: number;
  mensajeServidor?: string;
  requestId?: string;
  componentStack?: string;
}

export type EstadoReporteError = 'NUEVO' | 'EN_REVISION' | 'RESUELTO';

/** Radicado que el sistema entrega al enviar un reporte, para hacerle seguimiento. */
export interface RadicadoReporteError {
  /** Número consecutivo y legible, p. ej. `RPT-2026-000123`. */
  radicado: string;
  /** Firma del radicado, p. ej. `A1B2-C3D4-E5F6-7890`: comprueba que lo emitió el sistema. */
  firma: string;
  estado: EstadoReporteError;
  severidad: 'BAJA' | 'MEDIA' | 'ALTA';
  creadoEn: string | null;
}

/** Estado de un reporte propio, tal como lo ve quien lo envió. */
export interface SeguimientoReporteError extends RadicadoReporteError {
  modulo: string;
  endpoint: string;
  metodo: string;
  status: number;
  actualizadoEn: string | null;
}

interface RespuestaApi<T> {
  ok?: boolean;
  msg?: string;
  data?: T;
}

/**
 * Envía el reporte del usuario al backend y devuelve su RADICADO y FIRMA para el seguimiento. Nunca incluye body,
 * tokens ni headers de la petición fallida.
 * EN: Sends the user's error report and returns its ticket number and signature.
 */
export const enviarReporteError = async (input: EnviarReporteErrorInput): Promise<RadicadoReporteError> => {
  const res: RespuestaApi<RadicadoReporteError> = await apiFetch(ENDPOINT_REPORTES_ERROR, { method: 'POST', body: input });
  if (!res?.data?.radicado) throw new Error('El servidor no devolvió el radicado del reporte.');
  return res.data;
};

/** Consulta el estado de un reporte propio por su radicado (solo lo ve quien lo envió). */
export const consultarSeguimientoReporte = async (radicado: string): Promise<SeguimientoReporteError> => {
  const res: RespuestaApi<SeguimientoReporteError> = await apiFetch(
    `${ENDPOINT_REPORTES_ERROR}/seguimiento/${encodeURIComponent(radicado)}`,
    { method: 'GET', useAuth: true },
  );
  if (!res?.data) throw new Error('No encontramos un reporte con ese radicado.');
  return res.data;
};

/** Reportes del usuario autenticado con su radicado y estado (más recientes primero). */
export const listarMisReportes = async (): Promise<SeguimientoReporteError[]> => {
  const res: RespuestaApi<SeguimientoReporteError[]> = await apiFetch(
    `${ENDPOINT_REPORTES_ERROR}/mis-reportes`,
    { method: 'GET', useAuth: true },
  );
  return res?.data ?? [];
};
