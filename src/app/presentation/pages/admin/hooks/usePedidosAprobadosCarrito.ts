import { obtenerFacturaPdf } from '@/app/services/admin/pedidoFacturaPdfService';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { conDetalleConciliacion } from '@/app/services/pagos/conciliacionPago';
import { toast } from 'react-toastify';
import carritoService, { type AuditoriaProductoCheck, type PedidoAprobado, type PedidoEstadoCatalogo, type ProcesoCarrito, type VentaReferenciaAdmin } from '@/app/services/carritoService';
import { usePedidosAprobadosRealtime } from '@/app/realtime/usePedidosAprobadosRealtime';
import { useRealtimeConnectionStatus } from '@/app/realtime/useRealtimeConnectionStatus';
import { reenviarTransmisionDian } from '@/app/services/dianService';
import { EstadoPedidoForm, ESTADO_FORM_VACIO } from './pedidosAprobadosCarritoTipos';

/**
 * Estado, efectos y acciones de PedidosAprobadosCarrito. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePedidosAprobadosCarrito() {
  const [alcanceOpen, setAlcanceOpen] = useState(false);

  const [pedidos, setPedidos] = useState<PedidoAprobado[]>([]);

  const [total, setTotal] = useState(0);

  const [totalVentasAprobadas, setTotalVentasAprobadas] = useState(0);

  const [totalVentasSinImpuestos, setTotalVentasSinImpuestos] = useState(0);

  const [totalImpuestosVentas, setTotalImpuestosVentas] = useState(0);

  const [comisionWompi, setComisionWompi] = useState({
    comisionBase: 0,
    ivaComision: 0,
    descuentoTotal: 0,
    netoEstimado: 0,
  });

  const [monedaVentas, setMonedaVentas] = useState('COP');

  const [loading, setLoading] = useState(true);

  const [busqueda, setBusqueda] = useState('');

  const [qAplicada, setQAplicada] = useState('');

  const [pagina, setPagina] = useState(1);

  const [tamanoPagina, setTamanoPagina] = useState(25);

  const pedidosRequestId = useRef(0);
  const facturaRequestId = useRef(0);

  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());

  const [reaplicandoId, setReaplicandoId] = useState<string | null>(null);

  const [facturaElectronicaLoadingId, setFacturaElectronicaLoadingId] = useState<string | null>(null);

  const [correoFacturaLoadingId, setCorreoFacturaLoadingId] = useState<string | null>(null);

  const [facturaLoadingId, setFacturaLoadingId] = useState<string | null>(null);

  const [facturaPreview, setFacturaPreview] = useState<{ url: string; nombre: string } | null>(null);

  const [auditoriaOpen, setAuditoriaOpen] = useState(false);

  const [auditorias, setAuditorias] = useState<AuditoriaProductoCheck[]>([]);

  const [auditoriaTotal, setAuditoriaTotal] = useState(0);

  const [auditoriaLoading, setAuditoriaLoading] = useState(false);

  const [auditoriaFiltros, setAuditoriaFiltros] = useState({ q: '', estado: '', fechaDesde: '', fechaHasta: '' });

  /** Paginación de la auditoría de pagos: la página se pide al servidor (limit/skip), nunca se corta en el cliente. */
  const [auditoriaPagina, setAuditoriaPagina] = useState(1);

  const [auditoriaTamano, setAuditoriaTamano] = useState(25);

  const [ventasOpen, setVentasOpen] = useState(false);

  const [ventaDetalleId, setVentaDetalleId] = useState<string | null>(null);

  const ventasRequestId = useRef(0);

  const [ventasActualizadasEn, setVentasActualizadasEn] = useState<Date | null>(null);

  const [ventas, setVentas] = useState<VentaReferenciaAdmin[]>([]);

  const [ventasTotal, setVentasTotal] = useState(0);

  const [ventasLoading, setVentasLoading] = useState(false);

  const [ventasFiltros, setVentasFiltros] = useState({ q: '', estado: '' });

  const [ventaManualOpen, setVentaManualOpen] = useState(false);

  const [tercerosOpen, setTercerosOpen] = useState(false);

  const [procesos, setProcesos] = useState<ProcesoCarrito[]>([]);

  const [procesosResumen, setProcesosResumen] = useState({ publicos: 0, autenticados: 0, enPago: 0, abandonados: 0 });

  const [procesosLoading, setProcesosLoading] = useState(true);

  const [estadosPedido, setEstadosPedido] = useState<PedidoEstadoCatalogo[]>([]);

  const [estadosOpen, setEstadosOpen] = useState(false);

  const [estadosLoading, setEstadosLoading] = useState(false);

  const [estadoSaving, setEstadoSaving] = useState(false);

  const [actualizandoEstadoId, setActualizandoEstadoId] = useState<string | null>(null);

  const [estadoForm, setEstadoForm] = useState<EstadoPedidoForm>({ ...ESTADO_FORM_VACIO });

  const realtimeConnected = useRealtimeConnectionStatus();


  const activa = useRef(false);
  const turnos = useRef({ procesos: 0, auditorias: 0, estados: 0 });
  const operacionesEnCurso = useRef(new Set<string>());
  const consultaActual = useRef({ pagina, tamanoPagina, qAplicada });
  consultaActual.current = { pagina, tamanoPagina, qAplicada };
  useEffect(() => {
    activa.current = true;
    return () => {
      activa.current = false;
      pedidosRequestId.current++;
      ventasRequestId.current++;
      turnos.current.procesos++;
      turnos.current.auditorias++;
      turnos.current.estados++;
    };
  }, []);

  const cargarProcesos = useCallback(async ({ silencioso = false }: { silencioso?: boolean } = {}): Promise<void> => {
    if (!activa.current) return;
    const turno = ++turnos.current.procesos;
    const vigente = () => activa.current && turno === turnos.current.procesos;
    if (!silencioso) setProcesosLoading(true);
    try {
      const resp = await carritoService.listarProcesosEnCurso({ minutos: 30, limit: 100 });
      if (!vigente()) return;
      setProcesos(resp.data);
      setProcesosResumen(resp.resumen);
    } catch (error) {
      if (!vigente()) return;
      if (!silencioso) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los carritos en curso.');
      setProcesos([]);
      setProcesosResumen({ publicos: 0, autenticados: 0, enPago: 0, abandonados: 0 });
    } finally {
      if (vigente()) setProcesosLoading(false);
    }
  }, []);


  const cargarVentasReferencias = async (
    filtros: { q: string; estado: string } = ventasFiltros,
    { silencioso = false }: { silencioso?: boolean } = {},
  ): Promise<void> => {
    const requestId = ++ventasRequestId.current;
    try {
      if (!silencioso) setVentasLoading(true);
      const resp = await carritoService.listarVentasReferencias({ ...filtros, limit: 200 });
      if (!activa.current || requestId !== ventasRequestId.current) return;
      setVentas(resp.data);
      setVentasTotal(resp.total);
      setVentasActualizadasEn(new Date());
    } catch (error) {
      if (activa.current && !silencioso && requestId === ventasRequestId.current) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las ventas referenciadas.');
    } finally {
      if (activa.current && requestId === ventasRequestId.current) setVentasLoading(false);
    }
  };


  /**
   * Carga una página de la auditoría de pagos. `pagina` y `tamano` se pueden forzar (p. ej. Filtrar vuelve a la 1);
   * si no se indican se usan los del estado. Si la página pedida quedó fuera de rango (bajó el total), pide la última.
   */
  const cargarAuditorias = async ({ silencioso = false, pagina = auditoriaPagina, tamano = auditoriaTamano }: { silencioso?: boolean; pagina?: number; tamano?: number } = {}): Promise<void> => {
    if (!activa.current) return;
    const turno = ++turnos.current.auditorias;
    const vigente = () => activa.current && turno === turnos.current.auditorias;
    try {
      if (!silencioso) setAuditoriaLoading(true);
      const resp = await carritoService.listarAuditoriasProducto({ ...auditoriaFiltros, limit: tamano, skip: (pagina - 1) * tamano });
      if (!vigente()) return;
      const ultima = Math.max(1, Math.ceil(resp.total / tamano));
      if (pagina > ultima) {
        setAuditoriaPagina(ultima);
        return cargarAuditorias({ silencioso, pagina: ultima, tamano });
      }
      setAuditoriaPagina(pagina);
      setAuditoriaTamano(tamano);
      setAuditorias(conDetalleConciliacion(resp.data));
      setAuditoriaTotal(resp.total);
    } catch (error) {
      if (!vigente()) return;
      toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las auditorías.');
    } finally { if (vigente()) setAuditoriaLoading(false); }
  };


  // Sin polling: la auditoría abierta se refresca por socket (usePedidosAprobadosRealtime más abajo, scope 'auditorias-pago').



  useEffect(() => () => {
    if (facturaPreview?.url) URL.revokeObjectURL(facturaPreview.url);
  }, [facturaPreview?.url]);

  const visualizarFactura = async (pedido: PedidoAprobado): Promise<void> => {
    const turno = ++facturaRequestId.current;
    setFacturaLoadingId(pedido.id);
    try {
      const { blob, fileName } = await obtenerFacturaPdf(pedido);
      if (!activa.current || turno !== facturaRequestId.current) return;
      setFacturaPreview({ url: URL.createObjectURL(blob), nombre: fileName });
    } catch (err) {
      if (activa.current && turno === facturaRequestId.current) toast.error(err instanceof Error ? err.message : 'No se pudo visualizar la factura');
    } finally {
      if (activa.current && turno === facturaRequestId.current) setFacturaLoadingId(null);
    }
  };


  const descargarFactura = async (pedido: PedidoAprobado): Promise<void> => {
    setFacturaLoadingId(pedido.id);
    try {
      const { blob, fileName } = await obtenerFacturaPdf(pedido);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = fileName;
      enlace.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo descargar la factura');
    } finally {
      setFacturaLoadingId(null);
    }
  };


  const cargarEstadosPedido = useCallback(async ({ silencioso = false }: { silencioso?: boolean } = {}): Promise<void> => {
    if (!activa.current) return;
    const turno = ++turnos.current.estados;
    const vigente = () => activa.current && turno === turnos.current.estados;
    if (!silencioso) setEstadosLoading(true);
    try {
      const resp = await carritoService.listarEstadosPedido(true);
      if (!vigente()) return;
      setEstadosPedido(resp.data.sort((a, b) => a.orden - b.orden));
    } catch (error) {
      if (!vigente()) return;
      if (!silencioso) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los estados del pedido.');
    } finally {
      if (vigente()) setEstadosLoading(false);
    }
  }, []);


  const guardarEstadoCatalogo = async (): Promise<void> => {
    if (!estadoForm.nombre.trim() || !estadoForm.codigo.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    if (operacionesEnCurso.current.has('catalogo-estados')) return;
    operacionesEnCurso.current.add('catalogo-estados');
    setEstadoSaving(true);
    try {
      await carritoService.guardarEstadoPedido(estadoForm);
      toast.success('Estado de pedido guardado.');
      setEstadoForm({ ...ESTADO_FORM_VACIO });
      await cargarEstadosPedido({ silencioso: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el estado.');
    } finally {
      operacionesEnCurso.current.delete('catalogo-estados');
      if (activa.current) setEstadoSaving(false);
    }
  };


  const actualizarEstadoPedido = async (pedido: PedidoAprobado, codigo: string): Promise<void> => {
    if (!codigo || codigo === pedido.seguimiento?.estadoActual?.codigo) return;
    const clave = 'estado:' + pedido.id;
    if (operacionesEnCurso.current.has(clave)) return;
    operacionesEnCurso.current.add(clave);
    setActualizandoEstadoId(pedido.id);
    try {
      await carritoService.actualizarEstadoPedido(pedido.id, { codigo });
      toast.success('Seguimiento del pedido actualizado.');
      await cargar(qAplicada, { silencioso: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar el pedido.');
    } finally {
      operacionesEnCurso.current.delete(clave);
      if (activa.current) setActualizandoEstadoId(prev => prev === pedido.id ? null : prev);
    }
  };


  const cargar = useCallback(async (
    q = qAplicada,
    { silencioso = false }: { silencioso?: boolean } = {},
  ): Promise<void> => {
    if (!activa.current || consultaActual.current.pagina !== pagina
      || consultaActual.current.tamanoPagina !== tamanoPagina || consultaActual.current.qAplicada !== qAplicada) return;
    const requestId = ++pedidosRequestId.current;
    if (!silencioso) setLoading(true);
    try {
      const resp = await carritoService.listarPedidosAprobados({ limit: tamanoPagina, skip: (pagina - 1) * tamanoPagina, q: q || undefined });
      if (!activa.current || requestId !== pedidosRequestId.current) return;
      const ultimaPagina = Math.max(1, Math.ceil(resp.total / tamanoPagina));
      if (pagina > ultimaPagina) {
        setTotal(resp.total);
        setPagina(ultimaPagina);
        setExpandidos(new Set());
        return;
      }
      setPedidos(resp.data);
      setTotal(resp.total);
      setTotalVentasAprobadas(resp.totalVentasAprobadas);
      setTotalVentasSinImpuestos(resp.totalVentasSinImpuestos);
      setTotalImpuestosVentas(resp.totalImpuestosVentas);
      setComisionWompi(resp.comisionWompiEstimada);
      setMonedaVentas(resp.moneda);
    } catch (err) {
      if (requestId !== pedidosRequestId.current) return;
      toast.error(err instanceof Error ? err.message : 'No se pudieron cargar los pedidos');
      setPedidos([]);
      setTotal(0);
      setTotalVentasAprobadas(0);
      setTotalVentasSinImpuestos(0);
      setTotalImpuestosVentas(0);
      setComisionWompi({ comisionBase: 0, ivaComision: 0, descuentoTotal: 0, netoEstimado: 0 });
    } finally {
      if (activa.current && requestId === pedidosRequestId.current) setLoading(false);
    }
  }, [pagina, tamanoPagina, qAplicada]);


  useEffect(() => { void cargar(); }, [cargar]);

  useEffect(() => {
    void cargarProcesos();
    void cargarEstadosPedido();
  }, [cargarProcesos, cargarEstadosPedido]);


  useParametrizacionRealtime(['alcance-pedidos'], () => Promise.all([cargar(qAplicada, { silencioso: true }), cargarProcesos({ silencioso: true })]));

  usePedidosAprobadosRealtime(async (evento) => {
    const scopes = new Set(evento?.scopes || []);
    const tasks: Promise<void>[] = [];
    if (scopes.has('procesos-carrito')) tasks.push(cargarProcesos({ silencioso: true }));
    if (scopes.has('pedidos')) tasks.push(cargar(qAplicada, { silencioso: true }));
    if (scopes.has('estados-pedido')) tasks.push(cargarEstadosPedido({ silencioso: true }));
    if (auditoriaOpen && scopes.has('auditorias-pago')) tasks.push(cargarAuditorias({ silencioso: true }));
    if (ventasOpen && scopes.has('ventas-referenciadas')) tasks.push(cargarVentasReferencias(ventasFiltros, { silencioso: true }));
    await Promise.all(tasks);
  });


  const toggleExpand = (id: string): void => {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };


  const reaplicarKardex = async (pedidoId: string): Promise<void> => {
    const clave = 'kardex:' + pedidoId;
    if (operacionesEnCurso.current.has(clave)) return;
    operacionesEnCurso.current.add(clave);
    setReaplicandoId(pedidoId);
    try {
      const result = await carritoService.reaplicarKardexPedido(pedidoId);
      if (result?.ok) {
        const esPendiente = String(result.msg || '').toLowerCase().includes('kardex pendiente')
          || String(result.msg || '').toLowerCase().includes('kardex no aplicado');
        if (esPendiente) {
          toast.warning(result.msg || 'Kardex pendiente.');
        } else {
          toast.success(result.msg || 'Kardex actualizado correctamente.');
        }
        await cargar();
        if (ventasOpen) await cargarVentasReferencias(ventasFiltros);
      } else {
        const detalle = (result as { kardexDetalleError?: { causa?: string } })?.kardexDetalleError?.causa;
        toast.error(detalle || result.msg || 'No se pudo reaplicar el kardex.');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error reaplicando kardex');
    } finally {
      operacionesEnCurso.current.delete(clave);
      if (activa.current) setReaplicandoId(prev => prev === pedidoId ? null : prev);
    }
  };


  const procesarFacturaElectronica = async (pedido: PedidoAprobado): Promise<void> => {
    const clave = 'dian:' + pedido.id;
    if (operacionesEnCurso.current.has(clave)) return;
    operacionesEnCurso.current.add(clave);
    setFacturaElectronicaLoadingId(pedido.id);
    try {
      if (!pedido.facturaElectronica?.id) {
        const result = await carritoService.generarFacturaElectronicaPedido(pedido.id);
        toast.success(result.msg || 'Factura electronica construida. Ya puede transmitirla a la DIAN.');
      } else {
        await reenviarTransmisionDian(pedido.facturaElectronica.id);
        toast.success('Transmision a la DIAN solicitada. Consulte nuevamente para ver el resultado.');
      }
      await cargar(qAplicada, { silencioso: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo procesar la factura electronica.');
    } finally {
      operacionesEnCurso.current.delete(clave);
      if (activa.current) setFacturaElectronicaLoadingId(prev => prev === pedido.id ? null : prev);
    }
  };


  const reenviarCorreoFactura = async (pedido: PedidoAprobado): Promise<void> => {
    const clave = 'correo:' + pedido.id;
    if (operacionesEnCurso.current.has(clave)) return;
    operacionesEnCurso.current.add(clave);
    setCorreoFacturaLoadingId(pedido.id);
    try {
      const result = await carritoService.reenviarCorreoFacturaPedido(pedido.id);
      toast.success(result.msg || 'Correo de factura reenviado correctamente.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo reenviar el correo de la factura.');
    } finally {
      operacionesEnCurso.current.delete(clave);
      if (activa.current) setCorreoFacturaLoadingId(prev => prev === pedido.id ? null : prev);
    }
  };


  const cambiarPagina = (nueva: number): void => {
    if (nueva === pagina) return;
    pedidosRequestId.current += 1;
    setLoading(true);
    setPedidos([]);
    setExpandidos(new Set());
    setPagina(nueva);
  };

  const cambiarTamanoPagina = (nuevo: number): void => {
    pedidosRequestId.current += 1;
    setLoading(true);
    setPedidos([]);
    setExpandidos(new Set());
    setTamanoPagina(nuevo);
    setPagina(1);
  };

  const onBuscar = (): void => {
    const nuevaBusqueda = busqueda.trim();
    if (pagina === 1 && nuevaBusqueda === qAplicada) {
      void cargar();
      return;
    }
    pedidosRequestId.current += 1;
    setLoading(true);
    setPedidos([]);
    setExpandidos(new Set());
    setQAplicada(nuevaBusqueda);
    setPagina(1);
  };

  return {
    realtimeConnected,
    cargarVentasReferencias,
    cargarAuditorias,
    visualizarFactura,
    descargarFactura,
    cargarEstadosPedido,
    guardarEstadoCatalogo,
    actualizarEstadoPedido,
    cargar,
    toggleExpand,
    reaplicarKardex,
    procesarFacturaElectronica,
    reenviarCorreoFactura,
    cambiarPagina,
    cambiarTamanoPagina,
    onBuscar,
    alcanceOpen,
    setAlcanceOpen,
    pedidos,
    total,
    totalVentasAprobadas,
    totalVentasSinImpuestos,
    totalImpuestosVentas,
    comisionWompi,
    monedaVentas,
    loading,
    busqueda,
    setBusqueda,
    qAplicada,
    pagina,
    tamanoPagina,
    expandidos,
    reaplicandoId,
    facturaElectronicaLoadingId,
    correoFacturaLoadingId,
    facturaLoadingId,
    facturaPreview,
    setFacturaPreview,
    auditoriaOpen,
    setAuditoriaOpen,
    auditorias,
    auditoriaTotal,
    auditoriaLoading,
    auditoriaFiltros,
    setAuditoriaFiltros,
    auditoriaPagina,
    auditoriaTamano,
    ventasOpen,
    setVentasOpen,
    ventaDetalleId,
    setVentaDetalleId,
    ventasActualizadasEn,
    ventas,
    ventasTotal,
    ventasLoading,
    ventasFiltros,
    setVentasFiltros,
    ventaManualOpen,
    setVentaManualOpen,
    tercerosOpen,
    setTercerosOpen,
    procesos,
    procesosResumen,
    procesosLoading,
    estadosPedido,
    estadosOpen,
    setEstadosOpen,
    estadosLoading,
    estadoSaving,
    actualizandoEstadoId,
    estadoForm,
    setEstadoForm,
  };
}

/** Forma del estado y acciones que devuelve `usePedidosAprobadosCarrito` (la usan los componentes de sección). */
export type PedidosAprobadosCarritoEstado = ReturnType<typeof usePedidosAprobadosCarrito>;
