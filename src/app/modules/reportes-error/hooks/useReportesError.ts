import { useCallback, useEffect, useMemo, useState } from 'react';
import { cambiarEstadoReporte, listarReportesUsuarios } from '../api/reportesError.api';
import type {
  EstadoReporte,
  FiltroEstadoReporte,
  PaginaReportes,
  ReporteUsuario,
} from '../types/reportesError.types';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

/** Reportes por página que pide la pantalla. */
export const REPORTES_POR_PAGINA = 25;

/** Id con el que se identifica un reporte en el backend. */
export const idDeReporte = (reporte: ReporteUsuario): string => String(reporte._id ?? reporte.iud ?? '');

const normalizar = (valor: unknown): string => String(valor ?? '').trim().toLowerCase();

/**
 * Estado y acciones de la pantalla de reportes de usuarios.
 *
 * El filtro de estado y la paginación los aplica el backend; la búsqueda por texto (radicado, módulo, servicio,
 * descripción, referencia) se aplica sobre la página cargada. Cambiar el estado actualiza solo el reporte afectado.
 */
export function useReportesError() {
  const [pagina, setPagina] = useState(1);
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstadoReporte>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [datos, setDatos] = useState<PaginaReportes | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);

  /**
   * Consulta la página con promesas (los setState quedan dentro de callbacks) y apaga `cargando`.
   * Los indicadores se encienden en `recargar` o, al montar y al cambiar filtro/página, en el ajuste de abajo.
   */
  const consultarPagina = useCallback(() => listarReportesUsuarios({
    estado: filtroEstado === 'TODOS' ? undefined : filtroEstado,
    pagina,
    limite: REPORTES_POR_PAGINA,
  })
    .then(setDatos)
    .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No se pudieron cargar los reportes.'))
    .finally(() => setCargando(false)), [filtroEstado, pagina]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    await consultarPagina();
  }, [consultarPagina]);

  useAjustarAlCambiar([consultarPagina], () => {
    setCargando(true);
    setError(null);
  }, { incluirMontaje: true });

  useEffect(() => { void consultarPagina(); }, [consultarPagina]);

  /** Reportes nuevos o cambios de estado hechos en otra sesión: recarga la página visible sin indicador de carga. */
  const recargarSilencioso = useCallback(async () => {
    try {
      setDatos(await listarReportesUsuarios({
        estado: filtroEstado === 'TODOS' ? undefined : filtroEstado,
        pagina,
        limite: REPORTES_POR_PAGINA,
      }));
    } catch {
      // Un fallo del refresco en segundo plano conserva la lista que ya se está viendo.
    }
  }, [filtroEstado, pagina]);
  useEventoRealtime('reportesError', () => { void recargarSilencioso(); });

  /** Cambiar el filtro de estado vuelve a la primera página. */
  const cambiarFiltroEstado = useCallback((estado: FiltroEstadoReporte) => {
    setPagina(1);
    setFiltroEstado(estado);
  }, []);

  /** Cambia el estado de un reporte; devuelve el reporte actualizado o lanza el error para que la pantalla lo avise. */
  const cambiarEstado = useCallback(async (reporte: ReporteUsuario, estado: EstadoReporte) => {
    const id = idDeReporte(reporte);
    if (!id || reporte.estado === estado) return reporte;
    setActualizandoId(id);
    try {
      const actualizado = await cambiarEstadoReporte(id, estado);
      setDatos((previo) => (previo
        ? { ...previo, items: previo.items.map((r) => (idDeReporte(r) === id ? { ...r, estado: actualizado.estado ?? estado } : r)) }
        : previo));
      return actualizado;
    } finally {
      setActualizandoId(null);
    }
  }, []);

  const reportesFiltrados = useMemo(() => {
    const items = datos?.items ?? [];
    const texto = normalizar(busqueda);
    if (!texto) return items;
    return items.filter((r) => [r.radicado, r.modulo, r.ruta, r.endpoint, r.descripcionUsuario, r.requestId, r.mensajeServidor]
      .some((campo) => normalizar(campo).includes(texto)));
  }, [datos, busqueda]);

  const total = datos?.total ?? 0;
  const limite = datos?.limite ?? REPORTES_POR_PAGINA;
  const totalPaginas = Math.max(1, Math.ceil(total / limite));

  return {
    reportesFiltrados,
    total,
    pagina,
    totalPaginas,
    filtroEstado,
    busqueda,
    cargando,
    error,
    actualizandoId,
    setPagina,
    setBusqueda,
    cambiarFiltroEstado,
    cambiarEstado,
    recargar,
  };
}
