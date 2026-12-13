/** Coordina consultas y mutaciones; una respuesta de otra pagina/sesion no restaura datos ni duplica comandos. */
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useContextoComisiones } from '@/app/hooks/comisiones/useContextoComisiones';
import { toast } from 'react-toastify';
import pipelineBComisionService, { type PipelineBComisionDashboard, type PipelineBComisionQuery, type PipelineBComisionRegistro } from '@/app/services/pipelineBComisionService';
import { formatPesos } from './dashboardPipelineBComisionTipos';

/** Devuelve el dashboard y acciones de la sesion actual; los errores de transporte se notifican sin reejecutar comandos. */
export function useDashboardPipelineBComision() {
  const { scope, vigente, estaMontado } = useContextoComisiones();
  const [loading, setLoading] = useState(true);
  const [reencolando, setReencolando] = useState(false);
  const [modal, setModal] = useState({ scope, open: false });
  const [aprobandoId, setAprobandoId] = useState<string | null>(null);
  const [voucher, setVoucher] = useState<{ scope: object; valor: PipelineBComisionRegistro | null } | null>(null);
  /** Resultado de la última lectura junto con la consulta que lo pidió: un resultado de otra consulta no se muestra. */
  const [resultado, setResultado] = useState<{ consulta: object; datos: PipelineBComisionDashboard | null } | null>(null);
  /** Alcance en el que se lanzó el último comando; en estado (no en ref) para poder leerlo al pintar. */
  const [operacionScope, setOperacionScope] = useState<object | null>(null);
  const [filtro, setFiltro] = useState<{ estado: PipelineBComisionQuery['estado']; page: number }>({ estado: 'all', page: 1 });
  const { estado, page } = filtro;
  const lectura = useRef(0);
  /** Identidad de la consulta: cambia solo cuando cambia el alcance, el estado o la página. */
  const consulta = useMemo(() => ({ scope, estado, page }), [scope, estado, page]);
  /** Última consulta pintada; solo se lee en callbacks y efectos para descartar respuestas de consultas anteriores. */
  const consultaVigente = useRef(consulta);
  useEffect(() => { consultaVigente.current = consulta; }, [consulta]);
  const bloqueo = useRef<Promise<void> | null>(null);

  /** Latest request: estado y page=1 cambian juntos, sin cargar la pagina anterior para el nuevo filtro. */
  /** Hace la lectura de la consulta vigente; quien la invoque decide antes si marca `loading`. */
  const leerDashboard = useCallback((options?: { sincronizar?: boolean; silencioso?: boolean }): Promise<void> => {
    if (!vigente() || consultaVigente.current !== consulta) return Promise.resolve();
    const secuencia = ++lectura.current;
    const actual = () => vigente() && consultaVigente.current === consulta && lectura.current === secuencia;
    return pipelineBComisionService.obtenerDashboard({ page, limit: 15, estado, sincronizar: options?.sincronizar === true })
      .then((data) => {
        if (!actual()) return;
        setResultado({ consulta, datos: data });
        const sync = options?.sincronizar ? data.sincronizacionPipelineB : null;
        if (sync?.ok === false) toast.error(sync.pipelineA?.msg ? `${sync.msg || 'Error al sincronizar.'} (${sync.pipelineA.msg})` : sync.msg || 'Error al sincronizar comisiones.');
        else if (sync?.sincronizadas || sync?.pipelineA?.sincronizadas) toast.success((sync.msg || 'Sincronizacion completada.') + (sync.pipelineA?.sincronizadas ? ` | ${sync.pipelineA.sincronizadas} calculos de comision` : ''));
        else if (sync?.pipelineA?.omitidas) toast.warning(sync.pipelineA.msg || 'No se crearon calculos de comision. Revisa la configuracion y el detalle del resultado.');
      })
      .catch((error: unknown) => {
        if (!actual() || options?.silencioso) return;
        toast.error((error as Error)?.message || 'No se pudo cargar el dashboard de comisiones.'); setResultado({ consulta, datos: null });
      })
      .finally(() => { if (actual()) setLoading(false); });
  }, [consulta, estado, page, vigente]);
  const loadDashboard = useCallback((options?: { sincronizar?: boolean; silencioso?: boolean }): Promise<void> => {
    if (!vigente() || consultaVigente.current !== consulta) return Promise.resolve();
    if (!options?.silencioso) setLoading(true);
    return leerDashboard(options);
  }, [consulta, leerDashboard, vigente]);
  /** Última versión de la carga, para que un comando en vuelo recargue con la consulta actual. */
  const cargarActual = useRef(loadDashboard);
  useEffect(() => { cargarActual.current = loadDashboard; });
  // Una consulta nueva marca la carga durante el render (patrón en línea; `loading` ya nace en true al montar).
  const [consultaMarcada, setConsultaMarcada] = useState(consulta);
  if (consultaMarcada !== consulta) {
    setConsultaMarcada(consulta);
    setLoading(true);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intencional: al limpiar se invalida la lectura en vuelo incrementando el contador actual (no es un nodo DOM)
  useEffect(() => { void leerDashboard(); return () => { ++lectura.current; }; }, [leerDashboard]);
  useComisionesRealtime(() => loadDashboard({ silencioso: true }));

  /** Un comando en vuelo, tambien entre aprobacion y reencolado. Un GET fallido nunca repite el comando. */
  const ejecutar = useCallback((tipo: 'aprobar' | 'reencolar', row?: PipelineBComisionRegistro): Promise<void> => {
    if (!vigente()) return Promise.resolve();
    if (bloqueo.current) return bloqueo.current;
    setOperacionScope(scope);
    if (tipo === 'aprobar') setAprobandoId(row!.id); else setReencolando(true);
    const promesa = Promise.resolve().then(async () => {
      try {
        if (!vigente()) return;
        if (tipo === 'aprobar') {
          const result = await pipelineBComisionService.aprobar(row!.id);
          if (!vigente()) return;
          toast.success(`Comision calculada: ${formatPesos(result.comisionCalculada)} (${result.porcentajeTotal}%).`);
        } else {
          const result = await pipelineBComisionService.reencolar({ scan: true, limit: 50, fixOrigen: true });
          if (!vigente()) return;
          if (result.evaluadas === 0) toast.info(result.msg || 'No hay auditorias pendientes de comision.');
          else if (result.afectadas > 0) toast.success(`${result.evaluadas} reencolamientos: ${result.afectadas} con afectacion y ${result.sinAfectacion} sin cambios.`);
          else toast.info(result.msg || `${result.evaluadas} reencolamientos, ninguno produjo cambios.`);
          setModal({ scope, open: false });
        }
        await cargarActual.current({ sincronizar: tipo === 'reencolar' });
      } catch (error: unknown) {
        if (vigente()) toast.error((error as Error)?.message || 'No se pudo completar la operacion de comisiones.');
      } finally {
        if (bloqueo.current === promesa) {
          bloqueo.current = null;
          if (estaMontado()) { setReencolando(false); setAprobandoId(null); }
        }
      }
    });
    bloqueo.current = promesa; return promesa;
  }, [scope, vigente, estaMontado]);
  const dashboard = resultado?.consulta === consulta ? resultado.datos : null;
  const kpi = dashboard?.kpi, funnel = dashboard?.funnel, registros = dashboard?.registros ?? [];
  const detalleProductos = dashboard?.detalleProductos, kpiProductos = detalleProductos?.kpiProductos, paginacion = dashboard?.paginacion, flujo = dashboard?.flujo ?? [];
  const flujoDashboard = dashboard?.flujo;
  const maxFlujoCount = useMemo(() => Math.max(...(flujoDashboard ?? []).map(paso => paso.count), 1), [flujoDashboard]);
  const resumenProductosConRegla = useMemo(() => ({ base: Number(kpi?.montoBaseTotal ?? 0), comision: Number(kpi?.montoComisionTotal ?? 0), materializada: Number(kpi?.comisionMaterializadaTotal ?? 0) }), [kpi]);
  return { loadDashboard, confirmarReencolar: () => ejecutar('reencolar'), aprobarComision: (row: PipelineBComisionRegistro) => ejecutar('aprobar', row),
    kpi, funnel, registros, detalleProductos, kpiProductos, paginacion, flujo, maxFlujoCount, resumenProductosConRegla,
    loading: resultado?.consulta !== consulta || loading, reencolando: operacionScope === scope && reencolando,
    reencolarModalOpen: modal.scope === scope && modal.open, setReencolarModalOpen: (open: boolean) => setModal({ scope, open }),
    aprobandoId: operacionScope === scope ? aprobandoId : null,
    operacionPendiente: aprobandoId !== null || reencolando, voucherDetalle: voucher?.scope === scope ? voucher.valor : null,
    setVoucherDetalle: (valor: PipelineBComisionRegistro | null) => setVoucher({ scope, valor }), dashboard, estado,
    setEstado: (valor: PipelineBComisionQuery['estado']) => setFiltro({ estado: valor, page: 1 }),
    setPage: (valor: number | ((previo: number) => number)) => setFiltro(actual => ({ ...actual, page: typeof valor === 'function' ? valor(actual.page) : valor })),
  };
}
