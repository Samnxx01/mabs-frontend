import { useCallback, useEffect, useRef, useState } from 'react';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { conDetalleConciliacion } from '@/app/services/pagos/conciliacionPago';
import { toast } from 'react-toastify';
import carritoService, { type AuditoriaProductoCheck, type PedidoAprobado, type PedidoEstadoCatalogo, type ProcesoCarrito, type VentaReferenciaAdmin } from '@/app/services/carritoService';
import { validarMotivoAnulacion } from '@/app/utils/carrito/anulacionFactura';
import { usePedidosAprobadosRealtime } from '@/app/realtime/usePedidosAprobadosRealtime';
import { useRealtimeConnectionStatus } from '@/app/realtime/useRealtimeConnectionStatus';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { reenviarTransmisionDian } from '@/app/services/dianService';
import { EstadoPedidoForm, ESTADO_FORM_VACIO } from './pedidosAprobadosCarritoTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import { useIdsEnCurso } from './useIdsEnCurso';
import { useFacturacionMasiva } from './useFacturacionMasiva';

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

  const [errorPedidos, setErrorPedidos] = useState<string | null>(null);

  const auditoriasRequestId = useRef(0);

  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());

  const [reaplicandoId, setReaplicandoId] = useState<string | null>(null);

  const { ids: facturasElectronicasEnCurso, iniciar: iniciarFacturaElectronica, terminar: terminarFacturaElectronica } = useIdsEnCurso();

  const { ids: correosFacturaEnCurso, iniciar: iniciarCorreoFactura, terminar: terminarCorreoFactura } = useIdsEnCurso();

  const [facturaLoadingId, setFacturaLoadingId] = useState<string | null>(null);

  const [facturaPreview, setFacturaPreview] = useState<{ url: string; nombre: string } | null>(null);

  const [auditoriaOpen, setAuditoriaOpen] = useState(false);

  const [auditorias, setAuditorias] = useState<AuditoriaProductoCheck[]>([]);

  const [auditoriaTotal, setAuditoriaTotal] = useState(0);

  const [auditoriaLoading, setAuditoriaLoading] = useState(false);

  const [auditoriaFiltros, setAuditoriaFiltros] = useState({ q: '', estado: '', fechaDesde: '', fechaHasta: '' });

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

  const [estadosLoading, setEstadosLoading] = useState(true);

  const [estadoSaving, setEstadoSaving] = useState(false);

  const { ids: estadosEnCurso, iniciar: iniciarCambioEstado, terminar: terminarCambioEstado } = useIdsEnCurso();

  const [estadoForm, setEstadoForm] = useState<EstadoPedidoForm>({ ...ESTADO_FORM_VACIO });

  const realtimeConnected = useRealtimeConnectionStatus();


  /** Lee los carritos en curso; quien la invoque decide si marca la carga antes. */
  const leerProcesos = useCallback(({ silencioso = false }: { silencioso?: boolean } = {}): Promise<void> => carritoService
    .listarProcesosEnCurso({ minutos: 30, limit: 100 })
    .then((resp) => {
      setProcesos(resp.data);
      setProcesosResumen(resp.resumen);
    })
    .catch((error) => {
      if (!silencioso) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los carritos en curso.');
      setProcesos([]);
    })
    .finally(() => { if (!silencioso) setProcesosLoading(false); }), []);


  const cargarProcesos = useCallback((opciones: { silencioso?: boolean } = {}): Promise<void> => {
    if (!opciones.silencioso) setProcesosLoading(true);
    return leerProcesos(opciones);
  }, [leerProcesos]);


  const cargarVentasReferencias = async (
    filtros: { q: string; estado: string } = ventasFiltros,
    { silencioso = false }: { silencioso?: boolean } = {},
  ): Promise<void> => {
    const requestId = ++ventasRequestId.current;
    try {
      if (!silencioso) setVentasLoading(true);
      const resp = await carritoService.listarVentasReferencias({ ...filtros, limit: 200 });
      if (requestId !== ventasRequestId.current) return;
      setVentas(resp.data);
      setVentasTotal(resp.total);
      setVentasActualizadasEn(new Date());
    } catch (error) {
      if (!silencioso && requestId === ventasRequestId.current) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las ventas referenciadas.');
    } finally {
      if (requestId === ventasRequestId.current) setVentasLoading(false);
    }
  };


  const cargarAuditorias = async ({ silencioso = false }: { silencioso?: boolean } = {}): Promise<void> => {
    const requestId = ++auditoriasRequestId.current;
    try {
      if (!silencioso) setAuditoriaLoading(true);
      const resp = await carritoService.listarAuditoriasProducto({ ...auditoriaFiltros, limit: 200 });
      if (requestId !== auditoriasRequestId.current) return;
      setAuditorias(conDetalleConciliacion(resp.data));
      setAuditoriaTotal(resp.total);
    } catch (error) {
      if (requestId === auditoriasRequestId.current) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las auditorías.');
    } finally { if (requestId === auditoriasRequestId.current) setAuditoriaLoading(false); }
  };


  // Sin polling: la auditoría abierta se refresca por socket (usePedidosAprobadosRealtime más abajo, scope 'auditorias-pago').



  const obtenerFacturaPdf = async (pedido: PedidoAprobado): Promise<{ blob: Blob; fileName: string }> => {
    if (!pedido.transactionId) throw new Error('El pedido no tiene ID de transacción para generar la factura.');
    await carritoService.emitirComprobantePedidoPdf({
      transactionId: pedido.transactionId,
      facturaId: pedido.invoiceNumber || undefined,
      ventaReferencia: pedido.ventaReferencia || undefined,
      referenciaPago: pedido.referenciaPago || undefined,
      carritoId: pedido.carritoId || undefined,
      snapshot: {
        estado: pedido.pagoEstado,
        facturaId: pedido.invoiceNumber,
        ventaReferencia: pedido.ventaReferencia,
        transactionId: pedido.transactionId,
        referenciaPago: pedido.referenciaPago,
        monto: pedido.total,
        total: pedido.total,
        moneda: pedido.moneda,
        email: pedido.facturacion.email,
        fecha: pedido.emitidaEn || pedido.fechaPedido,
        datosFacturacion: pedido.facturacion,
        items: pedido.items.map((item) => ({
          name: item.nombre,
          sku: item.skuOrigen || item.sku,
          quantity: item.cantidad,
          price: item.precioVentaCobrado,
        })),
      },
    });
    return carritoService.descargarComprobantePedidoPdf(pedido.transactionId);
  };


  const visualizarFactura = async (pedido: PedidoAprobado): Promise<void> => {
    setFacturaLoadingId(pedido.id);
    try {
      const { blob, fileName } = await obtenerFacturaPdf(pedido);
      if (facturaPreview) URL.revokeObjectURL(facturaPreview.url);
      setFacturaPreview({ url: URL.createObjectURL(blob), nombre: fileName });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo visualizar la factura');
    } finally {
      setFacturaLoadingId(null);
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


  /** Lee el catálogo de estados; quien la invoque decide si marca la carga antes. */
  const leerEstadosPedido = useCallback(({ silencioso = false }: { silencioso?: boolean } = {}): Promise<void> => carritoService
    .listarEstadosPedido(true)
    .then((resp) => { setEstadosPedido(resp.data.sort((a, b) => a.orden - b.orden)); })
    .catch((error) => {
      if (!silencioso) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los estados del pedido.');
    })
    .finally(() => { if (!silencioso) setEstadosLoading(false); }), []);


  const cargarEstadosPedido = useCallback((opciones: { silencioso?: boolean } = {}): Promise<void> => {
    if (!opciones.silencioso) setEstadosLoading(true);
    return leerEstadosPedido(opciones);
  }, [leerEstadosPedido]);


  const guardarEstadoCatalogo = async (): Promise<void> => {
    if (!estadoForm.nombre.trim() || !estadoForm.codigo.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    setEstadoSaving(true);
    try {
      await carritoService.guardarEstadoPedido(estadoForm);
      toast.success('Estado de pedido guardado.');
      setEstadoForm({ ...ESTADO_FORM_VACIO });
      await cargarEstadosPedido({ silencioso: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el estado.');
    } finally {
      setEstadoSaving(false);
    }
  };


  /** Lee la página vigente de pedidos; quien la invoque decide si marca `loading` antes. */
  const leerPedidos = useCallback((q = qAplicada): Promise<void> => {
    const requestId = ++pedidosRequestId.current;
    return carritoService.listarPedidosAprobados({ limit: tamanoPagina, skip: (pagina - 1) * tamanoPagina, q: q || undefined })
      .then((resp) => {
        if (requestId !== pedidosRequestId.current) return;
        const ultimaPagina = Math.max(1, Math.ceil(resp.total / tamanoPagina));
        if (pagina > ultimaPagina) {
          setTotal(resp.total);
          setPagina(ultimaPagina);
          setExpandidos(new Set());
          return;
        }
        setErrorPedidos(null);
        setPedidos(resp.data);
        setTotal(resp.total);
        setTotalVentasAprobadas(resp.totalVentasAprobadas);
        setTotalVentasSinImpuestos(resp.totalVentasSinImpuestos);
        setTotalImpuestosVentas(resp.totalImpuestosVentas);
        setComisionWompi(resp.comisionWompiEstimada);
        setMonedaVentas(resp.moneda);
      })
      .catch((err) => {
        if (requestId !== pedidosRequestId.current) return;
        const mensaje = err instanceof Error ? err.message : 'No se pudieron cargar los pedidos';
        toast.error(mensaje);
        setErrorPedidos(mensaje);
        setPedidos([]);
        setTotal(0);
        setTotalVentasAprobadas(0);
        setComisionWompi({ comisionBase: 0, ivaComision: 0, descuentoTotal: 0, netoEstimado: 0 });
      })
      .finally(() => {
        if (requestId === pedidosRequestId.current) setLoading(false);
      });
  }, [pagina, tamanoPagina, qAplicada]);


  const cargar = useCallback((
    q = qAplicada,
    opciones: { silencioso?: boolean } = {},
  ): Promise<void> => {
    if (!opciones.silencioso) setLoading(true);
    return leerPedidos(q);
  }, [qAplicada, leerPedidos]);


  const actualizarEstadoPedido = async (pedido: PedidoAprobado, codigo: string): Promise<void> => {
    if (!codigo || codigo === pedido.seguimiento?.estadoActual?.codigo) return;
    if (!iniciarCambioEstado(pedido.id)) return;
    try {
      await carritoService.actualizarEstadoPedido(pedido.id, { codigo });
      toast.success('Seguimiento del pedido actualizado.');
      await cargar(qAplicada, { silencioso: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar el pedido.');
    } finally {
      terminarCambioEstado(pedido.id);
    }
  };


  // Al cambiar de página, tamaño o búsqueda: marca la carga durante el render (`loading` ya nace en true).
  useAjustarAlCambiar([leerPedidos], () => setLoading(true));
  useEffect(() => { void leerPedidos(); }, [leerPedidos]);

  useEffect(() => {
    void leerProcesos();
    void leerEstadosPedido();
  }, [leerProcesos, leerEstadosPedido]);


  useParametrizacionRealtime(['alcance-pedidos'], () => Promise.all([cargar(qAplicada, { silencioso: true }), cargarProcesos({ silencioso: true })]));

  // La DIAN respondió por una factura: se actualiza el estado de transmisión de la tabla sin indicador de carga.
  useEventoRealtime('dianTransmision', () => { void cargar(qAplicada, { silencioso: true }); });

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
      setReaplicandoId(null);
    }
  };


  const procesarFacturaElectronica = async (pedido: PedidoAprobado, reconstruir = false): Promise<void> => {
    if (!iniciarFacturaElectronica(pedido.id)) return;
    try {
      if (reconstruir || !pedido.facturaElectronica?.id) {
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
      terminarFacturaElectronica(pedido.id);
    }
  };


  /** Pedido cuya factura se va a anular (abre el diálogo), motivo y estado del envío. */
  const [anulacionPedido, setAnulacionPedido] = useState<PedidoAprobado | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState('');
  const [anulando, setAnulando] = useState(false);
  const abrirAnulacion = (pedido: PedidoAprobado): void => { setAnulacionPedido(pedido); setMotivoAnulacion(''); };
  const cerrarAnulacion = (): void => { if (!anulando) setAnulacionPedido(null); };
  /** Anula en el sistema (sin DIAN); si el backend responde que requiere nota crédito, lo muestra tal cual. */
  const confirmarAnulacion = async (): Promise<void> => {
    const pedido = anulacionPedido;
    const invalido = validarMotivoAnulacion(motivoAnulacion);
    if (!pedido?.invoiceId) return;
    if (invalido) { toast.error(invalido); return; }
    setAnulando(true);
    try {
      const r = await carritoService.anularFacturaPedido(pedido.invoiceId, motivoAnulacion);
      toast.success(r.msg || 'Factura anulada y kardex reversado.');
      setAnulacionPedido(null);
      await cargar(qAplicada, { silencioso: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo anular la factura.', { autoClose: 12000 });
    } finally {
      setAnulando(false);
    }
  };

  const reenviarCorreoFactura = async (pedido: PedidoAprobado): Promise<void> => {
    if (!iniciarCorreoFactura(pedido.id)) return;
    try {
      const result = await carritoService.reenviarCorreoFacturaPedido(pedido.id);
      toast.success(result.msg || 'Correo de factura reenviado correctamente.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo reenviar el correo de la factura.');
    } finally {
      terminarCorreoFactura(pedido.id);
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

  const facturacionMasiva = useFacturacionMasiva({
    pedidos,
    reiniciarAl: [pagina, tamanoPagina, qAplicada],
    iniciar: iniciarFacturaElectronica,
    terminar: terminarFacturaElectronica,
    recargar: () => cargar(qAplicada, { silencioso: true }),
  });

  return {
    facturacionMasiva,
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
    anulacionPedido, motivoAnulacion, setMotivoAnulacion, anulando, abrirAnulacion, cerrarAnulacion, confirmarAnulacion,
    cambiarPagina,
    cambiarTamanoPagina,
    onBuscar,
    alcanceOpen,
    setAlcanceOpen,
    pedidos,
    errorPedidos,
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
    facturasElectronicasEnCurso,
    correosFacturaEnCurso,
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
    estadosEnCurso,
    estadoForm,
    setEstadoForm,
  };
}

/** Forma del estado y acciones que devuelve `usePedidosAprobadosCarrito` (la usan los componentes de sección). */
export type PedidosAprobadosCarritoEstado = ReturnType<typeof usePedidosAprobadosCarrito>;
