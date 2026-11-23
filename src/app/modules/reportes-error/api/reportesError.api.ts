import { apiFetch } from '@/app/services/api';
import { ENDPOINT_REPORTES_ERROR } from '@/app/services/reporteErrorService';
import type { ConsultaReportes, EstadoReporte, PaginaReportes, ReporteUsuario } from '../types/reportesError.types';

/**
 * Endpoint de reportes (`/api/reportes-error`): la misma constante que usa el envío del reporte, para tener una sola
 * fuente. `apiFetch` no abre el modal de error si este endpoint falla (evita bucles).
 */
const BASE = ENDPOINT_REPORTES_ERROR;

/** Respuesta común del backend: `{ ok, data }` o `{ ok: false, msg }`. */
interface RespuestaApi<T> {
  ok?: boolean;
  msg?: string;
  data?: T;
}

/**
 * Lista los reportes enviados por los usuarios, paginados y con filtro opcional de estado.
 * Solo lo pueden usar quienes tengan la vista de administración de reportes.
 */
export const listarReportesUsuarios = async (consulta: ConsultaReportes = {}): Promise<PaginaReportes> => {
  const parametros = new URLSearchParams();
  if (consulta.estado) parametros.set('estado', consulta.estado);
  if (consulta.pagina) parametros.set('pagina', String(consulta.pagina));
  if (consulta.limite) parametros.set('limite', String(consulta.limite));
  const texto = parametros.toString();
  const res: RespuestaApi<PaginaReportes> = await apiFetch(`${BASE}${texto ? `?${texto}` : ''}`, {
    method: 'GET',
    useAuth: true,
  });
  return res?.data ?? { items: [], total: 0, pagina: 1, limite: consulta.limite ?? 50 };
};

/** Cambia el estado de un reporte (NUEVO, EN_REVISION, RESUELTO) y devuelve el reporte actualizado. */
export const cambiarEstadoReporte = async (id: string, estado: EstadoReporte): Promise<ReporteUsuario> => {
  const res: RespuestaApi<ReporteUsuario> = await apiFetch(`${BASE}/${encodeURIComponent(id)}/estado`, {
    method: 'PATCH',
    useAuth: true,
    body: { estado },
  });
  if (!res?.data) throw new Error(res?.msg || 'No se pudo actualizar el estado del reporte.');
  return res.data;
};
