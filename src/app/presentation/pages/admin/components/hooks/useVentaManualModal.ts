import { useEffect, useMemo, useState } from 'react';
import { formatDocNumero } from '../InventarioDocumentoSoporteConfigModal';
import { toast } from 'react-toastify';
import carritoService from '@/app/services/carritoService';
import productosService, { type BackendProducto } from '@/app/services/productosService';
import inventarioService, { type StockActualItem } from '@/app/services/inventarioService';
import metodoPagoService, { type MetodoPagoPadre } from '@/app/services/metodoPagoService';
import billingSecuencialService, { type BillingSecuencialTipoConfig } from '@/app/services/billingSecuencialService';
import terceroService from '@/app/services/terceroService';
import { getCarritoCatalogosFacturacion } from '@/app/services/admin/ventaManualModalService';
import { Linea, ImpuestoLinea, ReferidorBypass, DepartamentoCatalogo, TipoDocumentoCatalogo, idProducto, esDocumentoEmpresa, esMetodoEfectivo, Props } from './ventaManualModalTipos';

/**
 * Estado, efectos y acciones de VentaManualModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useVentaManualModal(props: Props) {
  const { open, onOpenChange, onCreated } = props;

  const [productos, setProductos] = useState<BackendProducto[]>([]);

  const [stock, setStock] = useState<StockActualItem[]>([]);

  const [metodosPago, setMetodosPago] = useState<MetodoPagoPadre[]>([]);

  const [metodoPagoCodigo, setMetodoPagoCodigo] = useState('');

  const [configSecuenciasOpen, setConfigSecuenciasOpen] = useState(false);

  const [secuenciasFactura, setSecuenciasFactura] = useState<BillingSecuencialTipoConfig[]>([]);

  const [facturaCodigoConfig, setFacturaCodigoConfig] = useState('');

  const [departamentos, setDepartamentos] = useState<DepartamentoCatalogo[]>([]);

  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumentoCatalogo[]>([]);

  const [buscandoTercero, setBuscandoTercero] = useState(false);

  const [terceroEncontrado, setTerceroEncontrado] = useState(false);

  const [lineas, setLineas] = useState<Linea[]>([{ productoId: '', cantidad: 1 }]);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [pipelineB, setPipelineB] = useState(false);

  const [pagoYaRecibido, setPagoYaRecibido] = useState(false);

  const [busquedasProducto, setBusquedasProducto] = useState<Record<number, string>>({});

  const [selectorProductoAbierto, setSelectorProductoAbierto] = useState<number | null>(null);

  const [sponsorUserId, setSponsorUserId] = useState('');

  const [referidoresBypass, setReferidoresBypass] = useState<ReferidorBypass[]>([]);

  const [cargandoReferidores, setCargandoReferidores] = useState(false);

  const [preview, setPreview] = useState<{ items: ImpuestoLinea[]; subtotal: number; totalImpuestos: number; total: number } | null>(null);

  const [calculandoImpuestos, setCalculandoImpuestos] = useState(false);

  const [enlacePago, setEnlacePago] = useState<{ url: string; referencia: string } | null>(null);

  const [cliente, setCliente] = useState({
    terceroId: '',
    tipoPersona: 'NATURAL' as 'NATURAL' | 'JURIDICA', tipoDocumento: 'CC', numeroDocumento: '',
    nombreCompleto: '', razonSocial: '', email: '', telefono: '', direccion: '', ciudad: '',
    departamento: '', ciudadId: '', departamentoId: '', pais: 'CO',
  });


  useEffect(() => {
    if (!open) return;
    setLoading(true);
    void Promise.all([
      productosService.listarProductosVentasAdmin(),
      inventarioService.stockActual(),
      metodoPagoService.listarPadres(),
      billingSecuencialService.listarTiposConfig(),
      getCarritoCatalogosFacturacion(),
    ]).then(([p, s, metodos, secuencias, catalogos]) => {
      const metodosActivos = metodos.filter((metodo) => metodo.estado !== false);
      setProductos(p);
      setStock(s);
      setMetodosPago(metodosActivos);
      const facturas = secuencias.filter((row) => {
        const clasificacion = String(row.tipoSecuencia || '').trim().toUpperCase();
        return row.activo !== false && ['FACTURA_POS', 'FACTURA_CONTADOR', 'FACTURA_VENTAS_B', 'FACTURAS_POS', 'FAC'].includes(clasificacion);
      });
      setSecuenciasFactura(facturas);
      setFacturaCodigoConfig((actual) => {
        if (actual && facturas.some((row) => String(row.codigo || '').toUpperCase() === actual)) return actual;
        const preferida = facturas.find((row) => String(row.codigo || '').toUpperCase() === 'FACTURA_POS');
        return String(preferida?.codigo || facturas[0]?.codigo || '').toUpperCase();
      });
      setDepartamentos(Array.isArray(catalogos?.data?.departamentos) ? catalogos.data.departamentos : []);
      const documentos = Array.isArray(catalogos?.data?.tiposDocumento) ? catalogos.data.tiposDocumento : [];
      setTiposDocumento(documentos);
      setCliente((actual) => {
        const disponibles = documentos.filter((tipo: TipoDocumentoCatalogo) => actual.tipoPersona === 'JURIDICA' ? esDocumentoEmpresa(tipo) : !esDocumentoEmpresa(tipo));
        return disponibles.some((tipo: TipoDocumentoCatalogo) => tipo.codigo === actual.tipoDocumento)
          ? actual
          : { ...actual, tipoDocumento: disponibles[0]?.codigo || '' };
      });
      setMetodoPagoCodigo((actual) => actual && metodosActivos.some((m) => m.codigo === actual) ? actual : '');
    })
      .catch((e) => toast.error(e instanceof Error ? e.message : 'No se pudo cargar productos y stock.'))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!metodoPagoCodigo) return;
    if (esMetodoEfectivo(metodosPago.find((metodo) => metodo.codigo === metodoPagoCodigo))) {
      setPagoYaRecibido(true);
    }
  }, [metodoPagoCodigo, metodosPago]);

  const ciudades = useMemo(
    () => departamentos.find((item) => item.departamentoId === cliente.departamentoId)?.ciudades || [],
    [departamentos, cliente.departamentoId],
  );

  const tiposDocumentoDisponibles = useMemo(() => {
    const filtrados = tiposDocumento.filter((tipo) => cliente.tipoPersona === 'JURIDICA' ? esDocumentoEmpresa(tipo) : !esDocumentoEmpresa(tipo));
    return filtrados.length ? filtrados : tiposDocumento;
  }, [tiposDocumento, cliente.tipoPersona]);

  const validacionDocumento = useMemo(
    () => tiposDocumento.find((tipo) => tipo.codigo === cliente.tipoDocumento)?.validacion,
    [tiposDocumento, cliente.tipoDocumento],
  );

  useEffect(() => {
    if (!open || !cliente.tipoDocumento || !cliente.numeroDocumento || !validacionDocumento) {
      setTerceroEncontrado(false);
      return;
    }
    const numero = cliente.numeroDocumento.trim();
    const longitudValida = numero.length >= validacionDocumento.minLength && numero.length <= validacionDocumento.maxLength;
    const formatoValido = validacionDocumento.soloNumeros ? /^\d+$/.test(numero) : /^[a-zA-Z0-9]+$/.test(numero);
    if (!longitudValida || !formatoValido) {
      setTerceroEncontrado(false);
      return;
    }
    let activo = true;
    const timer = window.setTimeout(() => {
      setBuscandoTercero(true);
      void terceroService.buscarPorDocumentoInterno(numero)
        .then(({ data }) => {
          if (!activo) return;
          if (!data) {
            setTerceroEncontrado(false);
            setCliente((actual) => ({ ...actual, terceroId: '' }));
            return;
          }
          setTerceroEncontrado(true);
          setCliente((actual) => ({
            ...actual,
            ...data,
            terceroId: data.terceroId || data.iud || '',
            numeroDocumento: numero,
          }));
        })
        .catch(() => { if (activo) setTerceroEncontrado(false); })
        .finally(() => { if (activo) setBuscandoTercero(false); });
    }, 450);
    return () => { activo = false; window.clearTimeout(timer); };
  }, [open, cliente.tipoDocumento, cliente.numeroDocumento, validacionDocumento]);

  useEffect(() => {
    if (!open || !pipelineB) return;
    setCargandoReferidores(true);
    void carritoService.listarReferidoresBypassPipelineB()
      .then((resp) => {
        const rows = resp.data || [];
        setReferidoresBypass(rows);
        if (sponsorUserId && !rows.some((row) => row.id === sponsorUserId)) setSponsorUserId('');
      })
      .catch((error) => {
        setReferidoresBypass([]);
        setSponsorUserId('');
        toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los referidores con bypass.');
      })
      .finally(() => setCargandoReferidores(false));
  }, [open, pipelineB]);


  const stockSku = useMemo(() => {
    const map = new Map<string, number>();
    stock.forEach((s) => map.set(s.sku, (map.get(s.sku) || 0) + Number(s.cantidadDisponible || 0)));
    return map;
  }, [stock]);

  const productosConStock = useMemo(() => productos.filter((producto) => {
    const relacion = producto.productoVentaRelacion;
    const sku = String(producto.sku || '').trim().toUpperCase();
    return Boolean(
      idProducto(producto)
      && relacion
      && relacion.estado !== false
      && relacion.manejaVentas !== false
      && String(producto.estadoCatalogo || '').toUpperCase() === 'ACTIVO'
      && sku
      && Number(stockSku.get(sku) || 0) > 0
    );
  }), [productos, stockSku]);

  useEffect(() => {
    const faltaColor = lineas.some((linea) => {
      const producto = productos.find((item) => idProducto(item) === linea.productoId);
      const colores = producto?.productoVentaRelacion?.coloresPermitidos || [];
      return colores.length > 0 && !linea.colorPantone;
    });
    if (!open || lineas.some((linea) => !linea.productoId || linea.cantidad < 1) || faltaColor) {
      setPreview(null);
      return;
    }
    let activo = true;
    const timer = window.setTimeout(() => {
      setCalculandoImpuestos(true);
      void carritoService.previsualizarVentaManual(lineas)
        .then((resp) => { if (activo) setPreview(resp.data || null); })
        .catch((error) => {
          if (!activo) return;
          setPreview(null);
          toast.error(error instanceof Error ? error.message : 'No se pudieron calcular los impuestos.');
        })
        .finally(() => { if (activo) setCalculandoImpuestos(false); });
    }, 300);
    return () => { activo = false; window.clearTimeout(timer); };
  }, [open, lineas, productos]);

  const cantidadSeleccionadaSku = lineas.reduce((map, linea) => {
    const producto = productos.find((p) => idProducto(p) === linea.productoId);
    const sku = String(producto?.sku || '').trim().toUpperCase();
    if (sku) map.set(sku, (map.get(sku) || 0) + Number(linea.cantidad || 0));
    return map;
  }, new Map<string, number>());

  const detalle = lineas.map((linea) => {
    const producto = productos.find((p) => idProducto(p) === linea.productoId);
    const sku = String(producto?.sku || '').trim().toUpperCase();
    const disponible = sku ? stockSku.get(sku) || 0 : 0;
    const colores = producto?.productoVentaRelacion?.coloresPermitidos || [];
    return {
      ...linea,
      producto,
      colores,
      faltaColor: colores.length > 0 && !linea.colorPantone,
      disponible,
      excede: !sku || (cantidadSeleccionadaSku.get(sku) || 0) > disponible,
    };
  });

  const previewPorProducto = useMemo(
    () => new Map((preview?.items || []).map((item) => [item.productoId, item])),
    [preview],
  );

  const total = preview?.total ?? detalle.reduce((sum, row) => sum + Number(row.producto?.precio || 0) * row.cantidad, 0);


  const guardar = async (): Promise<void> => {
    if (detalle.some((x) => !x.productoId || x.cantidad < 1 || x.excede)) { toast.error('Corrige productos, cantidades y disponibilidad.'); return; }
    if (detalle.some((x) => x.faltaColor)) { toast.error('Selecciona el color de cada producto que maneja colores.'); return; }
    if (!cliente.numeroDocumento || !cliente.email || !cliente.telefono || !cliente.direccion || !cliente.ciudad || !cliente.departamento || !cliente.ciudadId || !cliente.departamentoId) { toast.error('Completa los datos obligatorios y códigos geográficos del cliente.'); return; }
    if (pipelineB && !sponsorUserId.trim()) { toast.error('Indica el ID del usuario referidor para Pipeline B.'); return; }
    if (!metodoPagoCodigo) { toast.error('Selecciona el método de pago de la factura manual.'); return; }
    if (!facturaCodigoConfig) { toast.error('Selecciona la secuencia de la factura manual.'); return; }
    setSaving(true);
    try {
      const resp = await carritoService.crearVentaManual({
        items: lineas, metodoPagoCodigo, facturaCodigoConfig, datosFacturacion: {
          ...cliente,
          ciudadId: cliente.ciudadId || cliente.ciudad,
          departamentoId: cliente.departamentoId || cliente.departamento,
        },
        aplicaComisionPipelineB: pipelineB,
        sponsorUserId: pipelineB ? sponsorUserId.trim() : undefined,
        pagoYaRecibido,
      });
      if (pagoYaRecibido) {
        toast.success(resp.data?.facturaId
          ? `Factura ${resp.data.facturaId} creada y Kardex descontado.`
          : 'Venta pagada procesada correctamente.');
        onOpenChange(false);
        await onCreated();
        return;
      }
      const url = String(resp.data?.wompiCheckoutUrl || '').trim();
      if (!url) throw new Error('La venta fue creada, pero el servidor no devolvió el enlace del portal de pago.');
      setEnlacePago({ url, referencia: String(resp.data?.reference || resp.data?.referenciaManual || '') });
      toast.success('Enlace de pago generado. La factura se creará cuando Wompi confirme APPROVED.');
      await onCreated();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo crear la venta manual.'); }
    finally { setSaving(false); }
  };


  const secuenciaSeleccionada = secuenciasFactura.find((row) => String(row.codigo || '').toUpperCase() === facturaCodigoConfig);

  const numeroProximo = (row: BillingSecuencialTipoConfig) => formatDocNumero(row, row.proximoConsecutivo ?? (Number(row.siguiente || 0) + 1));

  const recargarSecuencias = async () => {
    try {
      const rows = await billingSecuencialService.listarTiposConfig();
      const facturas = rows.filter((row) => row.activo !== false && ['FACTURA_POS', 'FACTURA_CONTADOR', 'FACTURA_VENTAS_B', 'FACTURAS_POS', 'FAC'].includes(String(row.tipoSecuencia || '').trim().toUpperCase()));
      setSecuenciasFactura(facturas);
      setFacturaCodigoConfig((actual) => facturas.some((row) => String(row.codigo).toUpperCase() === actual) ? actual : String(facturas[0]?.codigo || '').toUpperCase());
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las secuencias.'); }
  };

  return {
    ciudades,
    tiposDocumentoDisponibles,
    validacionDocumento,
    stockSku,
    productosConStock,
    detalle,
    previewPorProducto,
    total,
    guardar,
    secuenciaSeleccionada,
    numeroProximo,
    recargarSecuencias,
    productos,
    stock,
    metodosPago,
    metodoPagoCodigo,
    setMetodoPagoCodigo,
    configSecuenciasOpen,
    setConfigSecuenciasOpen,
    secuenciasFactura,
    facturaCodigoConfig,
    setFacturaCodigoConfig,
    departamentos,
    tiposDocumento,
    buscandoTercero,
    terceroEncontrado,
    setTerceroEncontrado,
    lineas,
    setLineas,
    loading,
    saving,
    pipelineB,
    setPipelineB,
    pagoYaRecibido,
    setPagoYaRecibido,
    busquedasProducto,
    setBusquedasProducto,
    selectorProductoAbierto,
    setSelectorProductoAbierto,
    sponsorUserId,
    setSponsorUserId,
    referidoresBypass,
    cargandoReferidores,
    preview,
    calculandoImpuestos,
    enlacePago,
    cliente,
    setCliente,
  };
}
