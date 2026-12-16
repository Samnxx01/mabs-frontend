import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import pipelineBComisionService, { type PipelineBComisionDashboard, type PipelineBComisionQuery, type PipelineBComisionRegistro } from '@/app/services/pipelineBComisionService';
import { formatPesos } from './dashboardPipelineBComisionTipos';

/**
 * Estado, efectos y acciones de DashboardPipelineBComision. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useDashboardPipelineBComision() {
  const [loading, setLoading] = useState(true);

  const [reencolando, setReencolando] = useState(false);

  const [reencolarModalOpen, setReencolarModalOpen] = useState(false);

  const [aprobandoId, setAprobandoId] = useState<string | null>(null);

  const [voucherDetalle, setVoucherDetalle] = useState<PipelineBComisionRegistro | null>(null);

  const [dashboard, setDashboard] = useState<PipelineBComisionDashboard | null>(null);

  const [estado, setEstadoInterno] = useState<PipelineBComisionQuery['estado']>('all');

  const [page, setPage] = useState(1);


  const activa = useRef(false);
  const solicitud = useRef(0);
  const consultaActual = useRef({ estado, page });
  consultaActual.current = { estado, page };
  const escrituraEnCurso = useRef(false);

  useEffect(() => {
    activa.current = true;
    return () => { activa.current = false; solicitud.current += 1; };
  }, []);

  const setEstado = useCallback((valor: PipelineBComisionQuery['estado']) => {
    setPage(1);
    setEstadoInterno(valor);
  }, []);

  const loadDashboard = useCallback(async (options?: { sincronizar?: boolean; silencioso?: boolean }): Promise<void> => {
    if (!activa.current || consultaActual.current.estado !== estado || consultaActual.current.page !== page) return;
    const idSolicitud = ++solicitud.current;
    const vigente = () => activa.current && solicitud.current === idSolicitud
      && consultaActual.current.estado === estado && consultaActual.current.page === page;
    if (!options?.silencioso) setLoading(true);
    try {
      const data = await pipelineBComisionService.obtenerDashboard({
        page,
        limit: 15,
        estado,
        sincronizar: options?.sincronizar === true,
      });
      if (!vigente()) return;
      setDashboard(data);
      if (options?.sincronizar && data.sincronizacionPipelineB) {
        const sync = data.sincronizacionPipelineB;
        if (sync.ok === false) {
          const detalleA = sync.pipelineA?.msg;
          toast.error(
            detalleA
              ? `${sync.msg || 'Error al sincronizar.'} (${detalleA})`
              : sync.msg || 'Error al sincronizar Pipeline B.',
          );
        } else if (sync.sincronizadas || sync.pipelineA?.sincronizadas) {
          const pipelineA = sync.pipelineA;
          const msgPipelineA = pipelineA?.sincronizadas
            ? ` | calculocomissionsventas: ${pipelineA.sincronizadas} registro(s)`
            : '';
          toast.success((sync.msg || 'Sincronización completada.') + msgPipelineA);
        } else if (sync.pipelineA?.omitidas) {
          toast.warning(
            sync.pipelineA.msg
            || 'No se crearon registros en calculocomissionsventas. Revisa la consola del servidor.',
          );
        }
      }
    } catch (error: any) {
      if (!vigente()) return;
      // Un refresco en vivo que falla conserva lo que ya se ve.
      if (options?.silencioso) return;
      toast.error(error?.message || 'No se pudo cargar el dashboard de comisiones Pipeline B.');
      setDashboard(null);
    } finally {
      if (vigente()) setLoading(false);
    }
  }, [estado, page]);


  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useComisionesRealtime(() => loadDashboard({ silencioso: true }));





  const confirmarReencolar = async (): Promise<void> => {
    if (escrituraEnCurso.current) return;
    escrituraEnCurso.current = true;
    setReencolando(true);
    try {
      const result = await pipelineBComisionService.reencolar({
        scan: true,
        limit: 50,
        fixOrigen: true,
      });

      if (result.evaluadas === 0) {
        toast.info(result.msg || 'No hay auditorías pendientes de comisión.');
      } else if (result.afectadas > 0) {
        toast.success(
          `${result.evaluadas} reencolamiento(s): ${result.afectadas} con afectación y ${result.sinAfectacion} sin cambios.`,
        );
      } else {
        toast.info(
          result.msg || `${result.evaluadas} reencolamiento(s), ninguno produjo cambios.`,
        );
      }

      setReencolarModalOpen(false);
      await loadDashboard({ sincronizar: true });
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo reencolar comisiones Pipeline B.');
    } finally {
      escrituraEnCurso.current = false;
      if (activa.current) setReencolando(false);
    }
  };


  const aprobarComision = async (row: PipelineBComisionRegistro): Promise<void> => {
    if (escrituraEnCurso.current) return;
    escrituraEnCurso.current = true;
    setAprobandoId(row.id);
    try {
      const result = await pipelineBComisionService.aprobar(row.id);
      toast.success(`Comisión calculada: ${formatPesos(result.comisionCalculada)} (${result.porcentajeTotal}%).`);
      await loadDashboard();
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo aprobar y calcular la comisión.');
    } finally {
      escrituraEnCurso.current = false;
      if (activa.current) setAprobandoId(null);
    }
  };


  const rechazarComision = async (row: PipelineBComisionRegistro, motivo: string): Promise<boolean> => {
    if (escrituraEnCurso.current) return false;
    escrituraEnCurso.current = true;
    setAprobandoId(row.id);
    try {
      await pipelineBComisionService.rechazar(row.id, motivo);
      toast.success('Comisión rechazada.');
      await loadDashboard();
      return true;
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo rechazar la comisión.');
      return false;
    } finally {
      escrituraEnCurso.current = false;
      if (activa.current) setAprobandoId(null);
    }
  };
  const kpi = dashboard?.kpi;

  const funnel = dashboard?.funnel;

  const registros = dashboard?.registros ?? [];

  const detalleProductos = dashboard?.detalleProductos;

  const kpiProductos = detalleProductos?.kpiProductos;

  const paginacion = dashboard?.paginacion;

  const flujo = dashboard?.flujo ?? [];


  const maxFlujoCount = useMemo(
    () => Math.max(...flujo.map((paso) => paso.count), 1),
    [flujo],
  );


  const resumenProductosConRegla = useMemo(() => {
    const base = Number(kpi?.montoBaseTotal ?? 0);
    const comision = Number(kpi?.montoComisionTotal ?? 0);
    const materializada = Number(kpi?.comisionMaterializadaTotal ?? 0);
    return { base, comision, materializada };
  }, [kpi]);

  return {
    loadDashboard,
    confirmarReencolar,
    aprobarComision,
    rechazarComision,
    kpi,
    funnel,
    registros,
    detalleProductos,
    kpiProductos,
    paginacion,
    flujo,
    maxFlujoCount,
    resumenProductosConRegla,
    loading,
    reencolando,
    reencolarModalOpen,
    setReencolarModalOpen,
    aprobandoId,
    voucherDetalle,
    setVoucherDetalle,
    dashboard,
    estado,
    setEstado,
    setPage,
  };
}
