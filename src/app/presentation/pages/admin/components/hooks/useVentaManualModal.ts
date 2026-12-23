import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import carritoService from '@/app/services/carritoService';
import productosService, { type BackendProducto } from '@/app/services/productosService';
import inventarioService, { type StockActualItem } from '@/app/services/inventarioService';
import metodoPagoService, { type MetodoPagoPadre } from '@/app/services/metodoPagoService';
import terceroService from '@/app/services/terceroService';
import { getCarritoCatalogosFacturacion } from '@/app/services/admin/ventaManualModalService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { conservarElementos } from '@/app/utils/conservarIgual';
import { Linea, ImpuestoLinea, ReferidorBypass, DepartamentoCatalogo, TipoDocumentoCatalogo, idProducto, esMetodoEfectivo, filtrarProductosPorTexto, tiposDocumentoDePersona, money, Props } from './ventaManualModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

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

  const [departamentos, setDepartamentos] = useState<DepartamentoCatalogo[]>([]);

  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumentoCatalogo[]>([]);

  const [buscandoTercero, setBuscandoTercero] = useState(false);

  const [terceroEncontrado, setTerceroEncontrado] = useState(false);

  const [lineas, setLineas] = useState<Linea[]>([{ productoId: '', cantidad: 1 }]);

  const [loading, setLoading] = useState(false);

  const [efectivo, setEfectivo] = useState('');
  const [saving, setSaving] = useState(false);

  const [pipelineB, setPipelineB] = useState(false);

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


  // Al abrir: marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => { if (open) { setLoading(true); setEfectivo(''); } }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    void Promise.all([
      productosService.listarProductosVentasAdmin(),
      inventarioService.stockActual(),
      metodoPagoService.listarPadres(),
      getCarritoCatalogosFacturacion(),
    ]).then(([p, s, metodos, catalogos]) => {
      const metodosActivos = metodos.filter((metodo) => metodo.estado !== false);
      setProductos(p);
      setStock(s);
      setMetodosPago(metodosActivos);
      setDepartamentos(Array.isArray(catalogos?.data?.departamentos) ? catalogos.data.departamentos : []);
      const documentos = Array.isArray(catalogos?.data?.tiposDocumento) ? catalogos.data.tiposDocumento : [];
      setTiposDocumento(documentos);
      setCliente((actual) => {
        const disponibles = tiposDocumentoDePersona(documentos, actual.tipoPersona);
        return disponibles.some((tipo: TipoDocumentoCatalogo) => tipo.codigo === actual.tipoDocumento)
          ? actual
          : { ...actual, tipoDocumento: disponibles[0]?.codigo || '' };
      });
      setMetodoPagoCodigo((actual) => actual && metodosActivos.some((m) => m.codigo === actual) ? actual : '');
    })
      .catch((e) => toast.error(e instanceof Error ? e.message : 'No se pudo cargar productos y stock.'))
      .finally(() => setLoading(false));
  }, [open]);

  // Catálogos de facturación cambiados con el diálogo abierto: no se toca lo escrito del cliente y los
  // elementos sin cambios conservan su referencia para no repetir la búsqueda del tercero.
  const recargarCatalogos = (): void => {
    if (!open) return;
    void getCarritoCatalogosFacturacion()
      .then((catalogos) => {
        const ubicaciones = catalogos?.data?.departamentos;
        const documentos = catalogos?.data?.tiposDocumento;
        if (Array.isArray(ubicaciones)) setDepartamentos((previo) => conservarElementos(previo, ubicaciones));
        if (Array.isArray(documentos)) setTiposDocumento((previo) => conservarElementos(previo, documentos));
      })
      .catch(() => undefined);
  };
  useEventoRealtime('catalogosPerfil', recargarCatalogos);
  useContenidoPublicoEnVivo('ubicacion-colombia', recargarCatalogos);

  /** Método de pago en efectivo activo en metodopagos, si existe. */
  const metodoEfectivo = useMemo(() => metodosPago.find(esMetodoEfectivo), [metodosPago]);

  /** Solo el efectivo se da por recibido al crear la venta; los demás métodos generan enlace de pago. */
  const pagoYaRecibido = esMetodoEfectivo(metodosPago.find((metodo) => metodo.codigo === metodoPagoCodigo));

  const alternarPagoEfectivo = (activo: boolean) => setMetodoPagoCodigo(activo ? metodoEfectivo?.codigo || '' : '');

  const ciudades = useMemo(
    () => departamentos.find((item) => item.departamentoId === cliente.departamentoId)?.ciudades || [],
    [departamentos, cliente.departamentoId],
  );

  const tiposDocumentoDisponibles = useMemo(() => {
    const filtrados = tiposDocumentoDePersona(tiposDocumento, cliente.tipoPersona);
    return filtrados.length ? filtrados : tiposDocumento;
  }, [tiposDocumento, cliente.tipoPersona]);

  const validacionDocumento = useMemo(
    () => tiposDocumento.find((tipo) => tipo.codigo === cliente.tipoDocumento)?.validacion,
    [tiposDocumento, cliente.tipoDocumento],
  );

  /** Número de documento listo para consultar el tercero, o null si el formulario aún no lo permite. */
  const numeroConsultable = (): string | null => {
    if (!open || !cliente.tipoDocumento || !cliente.numeroDocumento || !validacionDocumento) return null;
    const numero = cliente.numeroDocumento.trim();
    const longitudValida = numero.length >= validacionDocumento.minLength && numero.length <= validacionDocumento.maxLength;
    const formatoValido = validacionDocumento.soloNumeros ? /^\d+$/.test(numero) : /^[a-zA-Z0-9]+$/.test(numero);
    return longitudValida && formatoValido ? numero : null;
  };

  // Sin documento consultable no hay tercero encontrado (se ajusta durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([open, cliente.tipoDocumento, cliente.numeroDocumento, validacionDocumento], () => {
    if (numeroConsultable() === null) setTerceroEncontrado(false);
  }, { incluirMontaje: true });
  useEffect(() => {
    const numero = numeroConsultable();
    if (numero === null) return;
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
  // eslint-disable-next-line react-hooks/exhaustive-deps -- numeroConsultable se recrea en cada render; sus entradas reales son exactamente estas
  }, [open, cliente.tipoDocumento, cliente.numeroDocumento, validacionDocumento]);

  // Al abrir con pipeline B: marca la carga de referidores durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, pipelineB], () => { if (open && pipelineB) setCargandoReferidores(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open || !pipelineB) return;
    void carritoService.listarReferidoresBypassPipelineB()
      .then((resp) => {
        const rows = (resp.data || []) as ReferidorBypass[];
        setReferidoresBypass(rows);
        setSponsorUserId((actual) => (actual && !rows.some((row) => row.id === actual) ? '' : actual));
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

  /** Verdadero si las líneas están completas (producto, cantidad y color exigido) para previsualizar impuestos. */
  const lineasListasParaPreview = (): boolean => {
    const faltaColor = lineas.some((linea) => {
      const producto = productos.find((item) => idProducto(item) === linea.productoId);
      const colores = producto?.productoVentaRelacion?.coloresPermitidos || [];
      return colores.length > 0 && !linea.colorPantone;
    });
    return open && !lineas.some((linea) => !linea.productoId || linea.cantidad < 1) && !faltaColor;
  };

  // Al cambiar las líneas se descarta la previsualización (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([open, lineas, productos], () => { setPreview(null); }, { incluirMontaje: true });
  useEffect(() => {
    if (!lineasListasParaPreview()) return;
    let activo = true;
    const timer = window.setTimeout(() => {
      setCalculandoImpuestos(true);
      void carritoService.previsualizarVentaManual(lineas)
        .then((resp) => { if (activo) setPreview((resp.data || null) as typeof preview); })
        .catch((error) => {
          if (!activo) return;
          setPreview(null);
          toast.error(error instanceof Error ? error.message : 'No se pudieron calcular los impuestos.');
        })
        .finally(() => { if (activo) setCalculandoImpuestos(false); });
    }, 300);
    return () => { activo = false; window.clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- lineasListasParaPreview se recrea en cada render; sus entradas reales son exactamente estas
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
      /** Valor de la línea antes de que el backend calcule los impuestos. */
      importe: Number(producto?.precio || 0) * linea.cantidad,
      excede: !sku || (cantidadSeleccionadaSku.get(sku) || 0) > disponible,
    };
  });

  const previewPorProducto = useMemo(
    () => new Map((preview?.items || []).map((item) => [item.productoId, item])),
    [preview],
  );

  const total = preview?.total ?? detalle.reduce((sum, row) => sum + row.importe, 0);


  const recibido = Number(efectivo);
  const efectivoInvalido = pagoYaRecibido && (!efectivo || !Number.isSafeInteger(recibido) || recibido < total);

  const guardar = async (): Promise<void> => {
    if (detalle.some((x) => !x.productoId || x.cantidad < 1 || x.excede)) { toast.error('Corrige productos, cantidades y disponibilidad.'); return; }
    if (detalle.some((x) => x.faltaColor)) { toast.error('Selecciona el color de cada producto que maneja colores.'); return; }
    if (!cliente.numeroDocumento || !cliente.email || !cliente.telefono || !cliente.direccion || !cliente.ciudad || !cliente.departamento || !cliente.ciudadId || !cliente.departamentoId) { toast.error('Completa los datos obligatorios y códigos geográficos del cliente.'); return; }
    if (pipelineB && !sponsorUserId.trim()) { toast.error('Indica el ID del usuario referidor para Pipeline B.'); return; }
    if (!metodoPagoCodigo) { toast.error('Selecciona el método de pago de la factura manual.'); return; }
    setSaving(true);
    try {
      const resp = await carritoService.crearVentaManual({
        items: lineas, metodoPagoCodigo, datosFacturacion: {
          ...cliente,
          ciudadId: cliente.ciudadId || cliente.ciudad,
          departamentoId: cliente.departamentoId || cliente.departamento,
        },
        aplicaComisionPipelineB: pipelineB,
        sponsorUserId: pipelineB ? sponsorUserId.trim() : undefined,
        pagoYaRecibido,
        efectivoRecibido: pagoYaRecibido ? recibido : undefined,
      });
      if (pagoYaRecibido) {
        const mensaje = resp.data?.facturaId
          ? `Factura ${resp.data.facturaId} creada y Kardex descontado.`
          : 'Venta pagada procesada correctamente.';
        const cambio = resp.data?.devolucion;
        const resumen = resp.data?.desglose as { subtotal: number; descuento: number; totalImpuestos: number; total: number } | undefined;
        const detallePago = resumen && typeof cambio === 'number'
          ? [
              mensaje,
              'Antes de descuentos: ' + money.format(resumen.subtotal + resumen.descuento),
              'Descuento: ' + money.format(resumen.descuento),
              'Base sin impuestos: ' + money.format(resumen.total - resumen.totalImpuestos),
              'Impuestos: ' + money.format(resumen.totalImpuestos),
              'Total: ' + money.format(resumen.total),
              'Recibido: ' + money.format(recibido),
              'Devolución: ' + money.format(cambio),
            ].join('\n')
          : mensaje;
        toast.success(detallePago, { autoClose: 15000, style: { whiteSpace: 'pre-line' } });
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


  /** Cambia el tipo de persona y propone el primer documento compatible; descarta el tercero cargado. */
  const cambiarTipoPersona = (tipoPersona: 'NATURAL' | 'JURIDICA'): void => {
    const disponibles = tiposDocumentoDePersona(tiposDocumento, tipoPersona);
    setTerceroEncontrado(false);
    setCliente({ ...cliente, terceroId: '', tipoPersona, tipoDocumento: disponibles[0]?.codigo || '' });
  };

  /** Cambia el tipo de documento y descarta el tercero cargado. */
  const cambiarTipoDocumento = (tipoDocumento: string): void => {
    setTerceroEncontrado(false);
    setCliente({ ...cliente, terceroId: '', tipoDocumento });
  };

  /** Cambia el número de documento y descarta el tercero cargado hasta repetir la búsqueda. */
  const cambiarNumeroDocumento = (numeroDocumento: string): void => {
    setTerceroEncontrado(false);
    setCliente({ ...cliente, terceroId: '', numeroDocumento });
  };

  /** Escribe un campo de texto libre del cliente. */
  const cambiarCampoCliente = (campo: 'razonSocial' | 'nombreCompleto' | 'email' | 'telefono' | 'direccion', valor: string): void => {
    setCliente({ ...cliente, [campo]: valor });
  };

  /** Selecciona el departamento y limpia la ciudad. */
  const cambiarDepartamento = (departamentoId: string): void => {
    const departamento = departamentos.find((item) => item.departamentoId === departamentoId);
    setCliente({ ...cliente, departamentoId, departamento: departamento?.nombre || '', ciudadId: '', ciudad: '' });
  };

  /** Selecciona la ciudad guardando código y nombre. */
  const cambiarCiudad = (ciudadId: string): void => {
    const ciudad = ciudades.find((item) => item.ciudadId === ciudadId);
    setCliente({ ...cliente, ciudadId, ciudad: ciudad?.nombre || '' });
  };

  /** Añade una línea vacía. */
  const agregarLinea = (): void => setLineas([...lineas, { productoId: '', cantidad: 1 }]);

  /** Quita la línea de la posición indicada. */
  const quitarLinea = (index: number): void => setLineas(lineas.filter((_, i) => i !== index));

  /** Asigna el producto a la línea, olvida el color y cierra el buscador. */
  const seleccionarProducto = (index: number, productoId: string): void => {
    setLineas(lineas.map((l, i) => i === index ? { ...l, productoId, colorPantone: undefined } : l));
    setSelectorProductoAbierto(null);
    setBusquedasProducto((prev) => ({ ...prev, [index]: '' }));
  };

  /** Texto escrito en el buscador de producto de una línea. */
  const buscarProducto = (index: number, texto: string): void => {
    setBusquedasProducto((prev) => ({ ...prev, [index]: texto }));
  };

  /** Productos con stock que coinciden con la búsqueda de la línea. */
  const productosDeLinea = (index: number) => filtrarProductosPorTexto(productosConStock, busquedasProducto[index]);

  /** Asigna el color a la línea. */
  const seleccionarColor = (index: number, colorPantone: string): void => {
    setLineas(lineas.map((linea, i) => i === index ? { ...linea, colorPantone } : linea));
  };

  /** Cambia la cantidad de la línea; el mínimo es 1. */
  const cambiarCantidad = (index: number, valor: string): void => {
    setLineas(lineas.map((l, i) => i === index ? { ...l, cantidad: Math.max(1, Number(valor) || 1) } : l));
  };

  /** Activa la comisión de Pipeline B; al apagarla se olvida el referidor. */
  const alternarPipelineB = (valor: boolean | 'indeterminate'): void => {
    const activo = valor === true;
    setPipelineB(activo);
    if (!activo) setSponsorUserId('');
  };

  /** Copia el enlace de pago al portapapeles. */
  const copiarEnlace = (): void => {
    if (!enlacePago) return;
    void navigator.clipboard.writeText(enlacePago.url).then(() => toast.success('Enlace copiado.'));
  };

  /** Abre el portal de pago en otra pestaña. */
  const abrirPortalPago = (): void => {
    if (!enlacePago) return;
    window.open(enlacePago.url, '_blank', 'noopener,noreferrer');
  };

  /** El botón de confirmar queda bloqueado mientras falten datos, cálculo o disponibilidad. */
  const confirmacionBloqueada = efectivoInvalido || loading || saving || calculandoImpuestos || !preview || !metodoPagoCodigo || total <= 0
    || detalle.some((x) => x.excede || x.faltaColor);


  return {
    cambiarTipoPersona,
    cambiarTipoDocumento,
    cambiarNumeroDocumento,
    cambiarCampoCliente,
    cambiarDepartamento,
    cambiarCiudad,
    agregarLinea,
    quitarLinea,
    seleccionarProducto,
    buscarProducto,
    productosDeLinea,
    seleccionarColor,
    cambiarCantidad,
    alternarPipelineB,
    copiarEnlace,
    abrirPortalPago,
    confirmacionBloqueada,
    ciudades,
    tiposDocumentoDisponibles,
    validacionDocumento,
    stockSku,
    detalle,
    efectivo, setEfectivo, recibido,
    previewPorProducto,
    total,
    guardar,
    metodosPago,
    metodoPagoCodigo,
    setMetodoPagoCodigo,
    departamentos,
    buscandoTercero,
    terceroEncontrado,
    lineas,
    loading,
    saving,
    pipelineB,
    pagoYaRecibido,
    metodoEfectivo,
    alternarPagoEfectivo,
    busquedasProducto,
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
  };
}
