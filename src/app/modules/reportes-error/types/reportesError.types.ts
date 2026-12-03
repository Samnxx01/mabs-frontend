/** Estado de un reporte de error enviado por un usuario. */
export type EstadoReporte = 'NUEVO' | 'EN_REVISION' | 'RESUELTO';

/** Severidad que el usuario (o el modal) asignó al reporte. */
export type SeveridadReporte = 'BAJA' | 'MEDIA' | 'ALTA';

/** Filtro de estado de la pantalla: un estado concreto o todos. */
export type FiltroEstadoReporte = 'TODOS' | EstadoReporte;

/**
 * Reporte de error enviado por un usuario desde el modal global ("Algo salió mal").
 * `radicado` y `firma` solo existen en los reportes creados desde que se radican; los anteriores no los tienen.
 */
export interface ReporteUsuario {
  /** Id del reporte (el backend camufla `_id`; `iud` por compatibilidad con otras respuestas). */
  _id?: string;
  iud?: string;
  /** Número consecutivo y legible, p. ej. `RPT-2026-000123`. */
  radicado?: string;
  /** Firma del radicado: comprueba que lo emitió el sistema. */
  firma?: string;
  modulo: string;
  ruta: string;
  endpoint: string;
  metodo: string;
  /** Status HTTP de la petición que falló (0 si no hubo respuesta). */
  status: number;
  mensajeServidor: string;
  /** Referencia para buscar el mismo fallo en el log del servidor. */
  requestId: string;
  descripcionUsuario: string;
  severidad: SeveridadReporte;
  estado: EstadoReporte;
  /** SISTEMA: registrado solo por el backend al fallar; USUARIO (o ausente): enviado desde el modal. */
  origen?: 'USUARIO' | 'SISTEMA';
  /** Causa real del fallo tomada del servidor. */
  logServidor?: string;
  /** Veces que se repitió el mismo fallo automático. */
  ocurrencias?: number;
  ultimaOcurrenciaEn?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Página de reportes devuelta por el backend. */
export interface PaginaReportes {
  items: ReporteUsuario[];
  total: number;
  pagina: number;
  limite: number;
}

/** Consulta de la lista: filtros que el backend sabe aplicar. */
export interface ConsultaReportes {
  estado?: EstadoReporte;
  pagina?: number;
  limite?: number;
}
