/**
 * Módulo Reportes de usuarios (frontend).
 *
 * Pantalla de administración de los errores que los usuarios reportan desde el modal global: lista con radicado,
 * servicio afectado y descripción, y cambio de estado para el seguimiento. El envío del reporte y su radicado viven
 * en `app/services/reporteErrorService.ts` y `ReporteErrorModal`.
 */
export { default as ReportesErrorPage } from './pages/ReportesErrorPage';
export { useReportesError } from './hooks/useReportesError';
export { listarReportesUsuarios, cambiarEstadoReporte } from './api/reportesError.api';
export type {
  ConsultaReportes,
  EstadoReporte,
  FiltroEstadoReporte,
  PaginaReportes,
  ReporteUsuario,
  SeveridadReporte,
} from './types/reportesError.types';
