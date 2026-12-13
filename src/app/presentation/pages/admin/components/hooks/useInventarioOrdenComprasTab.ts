import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildOrdenCompraRowActionCatalog } from '@/app/presentation/actions';
import { toast } from 'react-toastify';
import { getGovernedPath, isGovernedPathConfigured } from '@/app/services/governedNavigation';
import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import inventarioService, { type EstadoOrdenCompraConfig, type InventarioProveedor } from '@/app/services/inventarioService';
import { type InventarioOrdenCompra } from '@/app/services/inventarioService';
import { type RecepcionOrdenCompraResponse } from '@/app/services/inventarioService';
import { codigosEstadoPermitenComprobanteEntrada } from '@/app/presentation/pages/admin/utils/estadoOrdenCompraUi';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { type InventarioProveedorDraft } from '../InventarioProveedorModal';
import { ordenCompraTienePendienteRecepcion } from '../InventarioComprobanteEntradaParamModal';
import { DEFAULT_MONEY, sumSubtotalOrdenCompraDefault, InventarioOrdenComprasTabProps } from './inventarioOrdenComprasTabTipos';

/**
 * Estado, efectos y acciones de InventarioOrdenComprasTab. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioOrdenComprasTab(props: InventarioOrdenComprasTabProps) {
  const { proveedoresCompra = [], ordenesCompra = [], money, setProveedorModalOpen, abrirEditarOrdenCompra, guardarProveedorCompra, onProveedorActualizado, onProveedorEliminado, onOrdenEliminada, onOrdenActualizadaEnPadre, onIrAParametrizacionReglas, sumSubtotalOrdenCompra: sumSubtotalProp, esTenantSuperAdmin = false, config = null } = props;

  const moneyFmt = money ?? DEFAULT_MONEY;

  const sumSubtotalOrdenCompra = sumSubtotalProp ?? sumSubtotalOrdenCompraDefault;

  const recepcionAutomatica = config?.compras?.recepcionAutomatica === true;


  const [ordenEliminar, setOrdenEliminar] = useState<InventarioOrdenCompra | null>(null);

  const [motivoEliminar, setMotivoEliminar] = useState('');

  const [eliminando, setEliminando] = useState(false);

  const [ordenDetalles, setOrdenDetalles] = useState<InventarioOrdenCompra | null>(null);

  const [detallesOpen, setDetallesOpen] = useState(false);

  const [comprobanteOpen, setComprobanteOpen] = useState(false);

  const [comprobanteData, setComprobanteData] = useState<RecepcionOrdenCompraResponse | null>(null);

  const [comprobanteParamOpen, setComprobanteParamOpen] = useState(false);

  const [comprobanteDoc, setComprobanteDoc] = useState<{ tipo: string; numero: string } | null>(null);

  const [estadosOrdenOpen, setEstadosOrdenOpen] = useState(false);

  const [reglasContablesOpen, setReglasContablesOpen] = useState(false);

  const [estadosOrden, setEstadosOrden] = useState<EstadoOrdenCompraConfig[]>([]);

  const [localOrdenes, setLocalOrdenes] = useState<InventarioOrdenCompra[]>([]);

  const [localProveedores, setLocalProveedores] = useState<InventarioProveedor[]>([]);

  const [proveedorEdicion, setProveedorEdicion] = useState<InventarioProveedor | null>(null);

  const [proveedorEliminar, setProveedorEliminar] = useState<InventarioProveedor | null>(null);

  const [procesandoProveedor, setProcesandoProveedor] = useState(false);


  const ordenesUi = useMemo(
    () => (ordenesCompra.length > 0 ? ordenesCompra : localOrdenes),
    [ordenesCompra, localOrdenes],
  );


  // Búsqueda por SKU: consulta al backend las órdenes que contienen ese SKU en sus items.
  const [skuBusqueda, setSkuBusqueda] = useState('');

  // Tabla paginada en el servidor (incluida la búsqueda por SKU). Se vuelve a pedir cuando la lista compartida cambia
  // (alta, baja, edición o refresco por socket) sin moverse de página; la búsqueda vuelve a la 1.
  const ORDENES_PAGE_SIZE = 10;

  const skuFiltro = skuBusqueda.trim();

  const paginacionOrdenes = useListadoPaginado<InventarioOrdenCompra>(
    (page, limit) => inventarioService.listarOrdenesCompraPaginado({ page, limit, sku: skuFiltro || undefined }),
    {
      clave: skuFiltro,
      senal: ordenesUi,
      tamano: ORDENES_PAGE_SIZE,
      esperaMs: 350,
      alFallar: (error) => toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudieron cargar las órdenes.'),
    },
  );

  const ordenesTabla = paginacionOrdenes.filas;

  const ordenesVisibles = paginacionOrdenes.filas;

  const totalOrdenes = paginacionOrdenes.total;

  const totalPaginasOrdenes = paginacionOrdenes.totalPaginas;

  const paginaOrdenesActual = paginacionOrdenes.pagina;

  const setPaginaOrdenes = paginacionOrdenes.setPagina;

  const buscandoSku = paginacionOrdenes.cargando && Boolean(skuFiltro);

  const proveedoresUi = useMemo(
    () => (proveedoresCompra.length > 0 ? proveedoresCompra : localProveedores),
    [proveedoresCompra, localProveedores],
  );


  const estadosPermitenComprobanteEntrada = useMemo(
    () => codigosEstadoPermitenComprobanteEntrada(estadosOrden),
    [estadosOrden],
  );


  const ordenesConPendiente = useMemo(
    () => ordenesUi.filter(
      (oc) => ordenCompraTienePendienteRecepcion(oc) && estadosPermitenComprobanteEntrada.has(oc.estado),
    ),
    [ordenesUi, estadosPermitenComprobanteEntrada],
  );


  const abrirComprobanteEntrada = (): void => {
    if (!ordenesConPendiente.length) {
      toast.info(
        recepcionAutomatica
          ? 'No hay órdenes con mercancía pendiente. Las OC en RECIBIDA_TOTAL ya ingresaron al inventario al guardarse.'
          : 'No hay órdenes CONFIRMADAS con pendiente. Cree una OC, confírmela en Detalles y luego use Comprobante entrada.',
        { autoClose: 9000 },
      );
      return;
    }
    setComprobanteParamOpen(true);
  };


  useEffect(() => {
    let cancelled = false;
    inventarioService.listarEstadosOrdenCompra()
      .then((data) => {
        if (!cancelled) setEstadosOrden(data);
      })
      .catch((error) => {
        console.error('Error cargando estados OC:', error);
      });
    return () => {
      cancelled = true;
    };
  }, []);


  // Solo se piden las listas que el padre no entrega. Una lista vacía del padre no cuenta: él mismo la pide al entrar
  // en la pestaña y se duplicaba la petición.
  const needOrdenes = props.ordenesCompra === undefined;
  const needProv = props.proveedoresCompra === undefined;
  useEffect(() => {
    if (!needOrdenes && !needProv) return;

    let cancelled = false;
    const run = async (): Promise<void> => {
      try {
        const [o, p] = await Promise.all([
          needOrdenes ? inventarioService.listarOrdenesCompraCompletas() : Promise.resolve(null),
          needProv ? inventarioService.listarProveedoresCompra() : Promise.resolve(null),
        ]);
        if (cancelled) return;
        if (needOrdenes && o) setLocalOrdenes(o);
        if (needProv && p) setLocalProveedores(p);
      } catch (error) {
        if (cancelled) return;
        console.error('Error cargando catalogo de compras (panel):', error);
        toast.error(
          error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo cargar ordenes o proveedores.'
        );
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [needOrdenes, needProv]);


  /** Actualiza optimistamente una orden en el estado local y del padre. */
  const actualizarOrdenEnEstado = (orden: InventarioOrdenCompra): void => {
    const id = getOrdenCompraId(orden);
    setLocalOrdenes((prev) => prev.map((oc) => (getOrdenCompraId(oc) === id ? orden : oc)));
    onOrdenActualizadaEnPadre?.(orden);
  };


  const proveedorId = (proveedor: InventarioProveedor): string =>
    String(proveedor._id || proveedor.iud || '');


  const guardarProveedor = async (draft: InventarioProveedorDraft): Promise<void> => {
    if (!proveedorEdicion) {
      await guardarProveedorCompra(draft);
      return;
    }
    const id = proveedorId(proveedorEdicion);
    if (!id) {
      toast.error('El proveedor no tiene un ID valido.');
      return;
    }
    try {
      setProcesandoProveedor(true);
      const actualizado = await inventarioService.actualizarProveedorCompra(id, {
        nombre: draft.nombre.trim(),
        nit: draft.nit.trim(),
        correo: draft.correo.trim(),
        telefono: draft.telefono.trim(),
        direccion: draft.direccion.trim(),
        aplicaIva: draft.aplicaIva,
        tipoProveedorId: draft.tipoProveedorId || undefined,
        paisId: draft.paisId || undefined,
        departamentoId: draft.departamentoId || undefined,
        ciudadId: draft.ciudadId || undefined,
        responsabilidadesFiscales: draft.responsabilidadesFiscales,
      });
      setLocalProveedores((prev) => prev.map((item) => proveedorId(item) === id ? actualizado : item));
      onProveedorActualizado?.(actualizado);
      setProveedorEdicion(null);
      setProveedorModalOpen(false);
      toast.success('Proveedor actualizado.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el proveedor.');
    } finally {
      setProcesandoProveedor(false);
    }
  };


  const confirmarEliminarProveedor = async (): Promise<void> => {
    if (!proveedorEliminar) return;
    const id = proveedorId(proveedorEliminar);
    if (!id) return;
    try {
      setProcesandoProveedor(true);
      await inventarioService.eliminarProveedorCompra(id);
      setLocalProveedores((prev) => prev.filter((item) => proveedorId(item) !== id));
      onProveedorEliminado?.(id);
      setProveedorEliminar(null);
      toast.success('Proveedor desactivado.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo desactivar el proveedor.');
    } finally {
      setProcesandoProveedor(false);
    }
  };


  const eliminarOrden = useCallback(async (oc: InventarioOrdenCompra): Promise<void> => {
    const estaConfirmada = String(oc.estado || '').toUpperCase() !== 'VERIFICACION';
    const tieneRecepciones = (oc.nRecepciones ?? 0) > 0;
    const requiereCasoOmiso = estaConfirmada && tieneRecepciones;
    if (requiereCasoOmiso && !esTenantSuperAdmin) {
      toast.error('No se puede eliminar: la orden está confirmada y tiene comprobantes de entrada. Solo un SuperAdmin puede forzar la eliminación.');
      return;
    }
    setOrdenEliminar(oc);
    setMotivoEliminar('');
  }, [esTenantSuperAdmin]);


  const cerrarEliminarOrden = (): void => {
    if (eliminando) return;
    setOrdenEliminar(null);
    setMotivoEliminar('');
  };


  const confirmarEliminarOrden = async (): Promise<void> => {
    if (!ordenEliminar) return;
    const motivo = motivoEliminar.trim();
    if (!motivo) {
      toast.error('La justificación para eliminar es obligatoria.');
      return;
    }
    try {
      setEliminando(true);
      const estaConfirmada = String(ordenEliminar.estado || '').toUpperCase() !== 'VERIFICACION';
      const tieneRecepciones = (ordenEliminar.nRecepciones ?? 0) > 0;
      const confirmarCasoOmiso = esTenantSuperAdmin && estaConfirmada && tieneRecepciones;
      const result = await inventarioService.eliminarOrdenCompra(getOrdenCompraId(ordenEliminar), {
        justificacion: motivo,
        confirmarCasoOmiso,
      });
      toast.success(
        result?.casoOmisoTenant
          ? 'Orden eliminada por caso omiso del tenant. Auditoria registrada.'
          : result?.reversionAutomatica
          ? `Orden eliminada. Se reversaron y anularon ${result.recepcionesAnuladas ?? 0} recepcion(es).`
          : 'Orden eliminada.'
      );
      const eliminadoId = getOrdenCompraId(ordenEliminar);
      setOrdenEliminar(null);
      setMotivoEliminar('');
      // Actualización inmediata — no refetch
      setLocalOrdenes((prev) => prev.filter((oc) => getOrdenCompraId(oc) !== eliminadoId));
      onOrdenEliminada?.(eliminadoId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar.');
    } finally {
      setEliminando(false);
    }
  };


  const ordenCompraRowActionCatalog = useMemo(
    () =>
      buildOrdenCompraRowActionCatalog(
        {
          onVer: (oc) => {
            setOrdenDetalles(oc);
            setDetallesOpen(true);
          },
          onEditar: abrirEditarOrdenCompra,
          onEliminar: (oc) => void eliminarOrden(oc),
        },
        { esTenantSuperAdmin, estadosOrden },
      ),
    [abrirEditarOrdenCompra, eliminarOrden, esTenantSuperAdmin, estadosOrden],
  );

  const eliminacionForzadaTenant = Boolean(
    ordenEliminar &&
    esTenantSuperAdmin &&
    String(ordenEliminar.estado || '').toUpperCase() !== 'VERIFICACION' &&
    (ordenEliminar.nRecepciones ?? 0) > 0
  );

  /**
   * Cierra el diálogo y lleva a la parametrización de reglas contables: usa el redirect gobernado en una
   * pestaña nueva y, si no está configurado, la pestaña interna del padre.
   */
  const irAReglasContables = (): void => {
    setReglasContablesOpen(false);
    if (isGovernedPathConfigured('reglasContablesCompleta')) {
      window.open(getGovernedPath('reglasContablesCompleta'), '_blank', 'noopener');
      return;
    }
    onIrAParametrizacionReglas?.();
  };

  return {
    irAReglasContables,
    moneyFmt,
    sumSubtotalOrdenCompra,
    recepcionAutomatica,
    ordenesUi,
    ordenesTabla,
    totalPaginasOrdenes,
    totalOrdenes,
    paginaOrdenesActual,
    ordenesVisibles,
    proveedoresUi,
    abrirComprobanteEntrada,
    actualizarOrdenEnEstado,
    guardarProveedor,
    confirmarEliminarProveedor,
    cerrarEliminarOrden,
    confirmarEliminarOrden,
    ordenCompraRowActionCatalog,
    eliminacionForzadaTenant,
    ordenEliminar,
    motivoEliminar,
    setMotivoEliminar,
    eliminando,
    ordenDetalles,
    setOrdenDetalles,
    detallesOpen,
    setDetallesOpen,
    comprobanteOpen,
    setComprobanteOpen,
    comprobanteData,
    setComprobanteData,
    comprobanteParamOpen,
    setComprobanteParamOpen,
    comprobanteDoc,
    setComprobanteDoc,
    estadosOrdenOpen,
    setEstadosOrdenOpen,
    reglasContablesOpen,
    setReglasContablesOpen,
    estadosOrden,
    setEstadosOrden,
    localOrdenes,
    setLocalOrdenes,
    proveedorEdicion,
    setProveedorEdicion,
    proveedorEliminar,
    setProveedorEliminar,
    procesandoProveedor,
    skuBusqueda,
    setSkuBusqueda,
    buscandoSku,
    setPaginaOrdenes,
  };
}
