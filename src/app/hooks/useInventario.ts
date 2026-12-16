import { useInventarioMovimientos } from '@/app/hooks/inventario/useInventarioMovimientos';
import { useInventarioSku } from '@/app/hooks/inventario/useInventarioSku';
import { useInventarioCatalogos } from '@/app/hooks/inventario/useInventarioCatalogos';
import { useInventarioBodegas } from '@/app/hooks/inventario/useInventarioBodegas';
import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { useInventarioRealtime } from "@/app/hooks/inventario/useInventarioRealtime";
import { useInventarioLecturas } from "@/app/hooks/inventario/useInventarioLecturas";
import { useAjustesPaginados } from "@/app/hooks/inventario/useAjustesPaginados";
import { useListadoPaginado } from "@/app/hooks/useListadoPaginado";
import { useInventarioTarjetasDinamicas } from "@/app/hooks/inventario/useInventarioTarjetasDinamicas";
import { useBarcodeScanner } from "@/app/hooks/useBarcodeScanner";
import { useAuth } from "@/app/providers/AuthProvider";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import * as inventarioCalculos from "@/app/services/inventario/inventarioCalculosService";
import { MovimientoForm, movimientoInicial, resolverMotivoPorTipo } from "@/app/services/inventario/inventarioFormulariosService";
import { filtrarTiposMovimientoKardexEntrada, idTipoMovimiento, resolverTipoMovimientoKardexEntradaPorDefecto } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import { getOrdenCompraId } from "@/app/services/inventario/ordenCompraIdUtils";
import inventarioService, { type AjusteInventario, type BodegaInventario, type EstadoAjuste, type InventarioConfig, type InventarioMotivoMovimiento, type InventarioMovimiento, type InventarioOrdenCompra, type InventarioProveedor, type InventarioSaldo, type InventarioTipoMovimiento, type InventarioUnidadMedida, type MonedaInventarioConfig, type StockActualItem } from "@/app/services/inventarioService";
import productosService from "@/app/services/productosService";
import type { InventarioProveedorDraft } from "@/app/types/inventarioProductosPresentacion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
export type InventarioPageProps = {
    /** Rutas dinámicas que deben abrir una pestaña concreta al montar (p. ej. wrapper `InventarioOrdenComprasTab.tsx`). */
    initialActiveTab?: InventarioTabValue;
};
/** @module Vista de Inventario. Renderiza el contrato del hook y conecta eventos visuales. */
export function useInventario(props: InventarioPageProps = {}) {
    const iniciarLectura = useInventarioLecturas();
    const { initialActiveTab } = props;
    const { user } = useAuth();
    const realtimeConnected = useRealtimeConnectionStatus();
    const { menuTabs: inventarioMenuTabs, loading: loadingInventarioTabs } = useInventarioTarjetasDinamicas(user);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState<InventarioConfig | null>(null);
    const [bodegas, setBodegas] = useState<BodegaInventario[]>([]);
    const [stockActual, setStockActual] = useState<StockActualItem[]>([]);
    const [tiposMovimiento, setTiposMovimiento] = useState<InventarioTipoMovimiento[]>([]);
    const [unidadesMedida, setUnidadesMedida] = useState<InventarioUnidadMedida[]>([]);
    const [kardex, setKardexFilas] = useState<InventarioMovimiento[]>([]);
    const [kardexFiltro, setKardexFiltro] = useState<{ sku?: string; bodega?: string }>({});
    /** Guarda las filas del kardex junto con el filtro con el que se pidieron (lo necesita la tabla paginada). */
    const setKardex = (filas: InventarioMovimiento[] | ((previas: InventarioMovimiento[]) => InventarioMovimiento[]), filtro: { sku?: string; bodega?: string } = {}): void => {
        setKardexFilas(filas);
        // Una actualización parcial (función) no cambia el filtro con el que se consultó.
        if (typeof filas !== 'function') setKardexFiltro(filtro);
    };
    // Tabla del kardex paginada en el servidor; se vuelve a pedir cuando se refresca el kardex, sin cambiar de página.
    const paginacionKardex = useListadoPaginado<InventarioMovimiento>(
        (page, limit) => inventarioService.listarKardexPaginado({ ...kardexFiltro, page, limit }),
        { clave: `${kardexFiltro.sku ?? ''}|${kardexFiltro.bodega ?? ''}`, senal: kardex, activo: kardex.length > 0, alFallar: (error) => console.error('Error paginando kardex:', error) },
    );
    const [ajustes, setAjustes] = useState<AjusteInventario[]>([]);
    const [stockConsulta, setStockConsulta] = useState<InventarioSaldo | null>(null);
    const [stockFiltro, setStockFiltro] = useState({ sku: '' });
    const [bodegaVistaStock, setBodegaVistaStock] = useState('');
    const [movimientoForm, setMovimientoForm] = useState<MovimientoForm>(movimientoInicial);
    const [activeTab, setActiveTab] = useState<InventarioTabValue>(() => {
        const t = initialActiveTab ?? 'stock';
        if (t === 'config')
            return 'stock';
        return t;
    });
    const [kardexControlModalOpen, setKardexControlModalOpen] = useState(false);
    const [kardexControlAyudaOpen, setKardexControlAyudaOpen] = useState(false);
    const [kardexOmitirControlDuplicadoDraft, setKardexOmitirControlDuplicadoDraft] = useState(false);
    const [proveedoresCompra, setProveedoresCompra] = useState<InventarioProveedor[]>([]);
    const [proveedorModalOpen, setProveedorModalOpen] = useState(false);
    const [ordenCompraModalOpen, setOrdenCompraModalOpen] = useState(false);
    const [ordenEditando, setOrdenEditando] = useState<InventarioOrdenCompra | null>(null);
    const [ordenesCompra, setOrdenesCompra] = useState<InventarioOrdenCompra[]>([]);
    const [motivosMovimiento, setMotivosMovimiento] = useState<InventarioMotivoMovimiento[]>([]);
    const [causalMotivoModalOpen, setCausalMotivoModalOpen] = useState(false);
    const [estadosMovimientoModalOpen, setEstadosMovimientoModalOpen] = useState(false);
    const handleOrdenCompraModalChange = (nextOpen: boolean): void => {
        setOrdenCompraModalOpen(nextOpen);
        if (!nextOpen)
            setOrdenEditando(null);
    };
    const abrirNuevaOrdenCompra = (): void => {
        setOrdenEditando(null);
        setOrdenCompraModalOpen(true);
    };
    const abrirEditarOrdenCompra = async (oc: InventarioOrdenCompra): Promise<void> => {
        const id = getOrdenCompraId(oc);
        if (!id) {
            toast.error('No se identificó la orden de compra.');
            return;
        }
        try {
            setSaving(true);
            const completa = await inventarioService.obtenerOrdenCompra(id);
            setOrdenEditando(completa);
            setOrdenCompraModalOpen(true);
        }
        catch (error) {
            console.error('Error cargando orden para editar:', error);
            setOrdenEditando(oc);
            setOrdenCompraModalOpen(true);
            toast.warning('Se abrió con datos del listado. Si faltan campos, recargue e intente de nuevo.');
        }
        finally {
            setSaving(false);
        }
    };
    const refrescarStockResumen = async (filtros?: {
        sku?: string;
        bodega?: string;
    }): Promise<StockActualItem[]> => {
        const stock = await inventarioService.stockActual({
            sku: filtros?.sku?.trim() || undefined,
            bodega: filtros?.bodega?.trim() || undefined,
        });
        setStockActual(stock);
        return stock;
    };
    // La lista de ajustes viene paginada; los pendientes los cuenta el backend sobre todo el filtro, no sobre la página.
    const ajustesPaginacion = useAjustesPaginados();
    const resumen = useMemo(() => ({ ...inventarioCalculos.resumenInventario(stockActual, ajustes), pendientes: ajustesPaginacion.pendientes }), [ajustes, stockActual, ajustesPaginacion.pendientes]);
    const bodegaOptions = useMemo(() => bodegas.filter((b) => b.estado).map((bodega) => bodega.nombre), [bodegas]);
    const tenantScope = user?.auth?.tenantScope || {};
    const nombreCorporativoImpresion = useMemo(() => {
        const currentUser = user as Record<string, any> | null;
        return String(currentUser?.corporativo?.razon_social
            || currentUser?.tenantCorporativo?.razon_social
            || currentUser?.perfil?.corporativo?.razon_social
            || currentUser?.perfil?.razon_social
            || currentUser?.empresa
            || currentUser?.nombreEmpresa
            || 'Mabs by Gabs').trim();
    }, [user]);
    const puedeGestionarSku = Boolean(user?.tenantSuperAdminId
        || user?.tenantGlobalId
        || tenantScope?.tenantSuperAdminId
        || tenantScope?.tenantGlobalId);
    const esUsuarioTenantSuperAdmin = Boolean(String(user?.tenantSuperAdminId || tenantScope?.tenantSuperAdminId || '').trim());
    const tiposMovimientoActivos = useMemo(() => tiposMovimiento.filter((tipo) => tipo.estado), [tiposMovimiento]);
    const tiposMovimientoEntradaActivos = useMemo(() => filtrarTiposMovimientoKardexEntrada(tiposMovimientoActivos), [tiposMovimientoActivos]);
    const sumSubtotalOrdenCompra = (oc: InventarioOrdenCompra) => inventarioCalculos.sumSubtotalOrdenCompra(oc);
    const calcularCostoUnitarioOrdenCompra = (item: InventarioOrdenCompra['items'][number]) => inventarioCalculos.calcularCostoUnitarioOrdenCompra(item);
    const {
        ajusteForm,
        setAjusteForm,
        ajusteFiltro,
        setAjusteFiltro,
        comprobantesEntradaMov,
        setComprobantesEntradaMov,
        comprobanteVistaOpen,
        setComprobanteVistaOpen,
        comprobanteVistaId,
        setComprobanteVistaId,
        reporteKardexOpen,
        setReporteKardexOpen,
        reporteKardexRecepcionId,
        setReporteKardexRecepcionId,
        comprobanteEntradaOpen,
        setComprobanteEntradaOpen,
        comprobanteEntradaData,
        setComprobanteEntradaData,
        comprobanteEntradaDoc,
        setComprobanteEntradaDoc,
        confirmandoComprobanteIds,
        recargarComprobantesEntrada,
        confirmarComprobanteMovimiento,
        seleccionarLineaComprobanteSalida,
        seleccionarLineaComprobanteEntradaCompra,
        seleccionarLineaOrdenCompraMovimiento,
        registrarMovimiento,
        solicitarAjuste,
        cambiarEstadoAjuste,
        registrandoMovimientoActual
    } = useInventarioMovimientos({
        setMovimientoForm,
        tiposMovimientoEntradaActivos,
        motivosMovimiento,
        ordenesCompra,
        calcularCostoUnitarioOrdenCompra,
        movimientoForm,
        setStockActual,
        setKardex,
        setOrdenesCompra,
        setSaving,
        setAjustes,
        refreshAjustes: (...args) => refreshAjustes(...args)
    });

    const loadData = async (): Promise<void> => {
        const vigente = iniciarLectura('carga');
        const stockVigente = iniciarLectura('stock');
        const ajustesVigentes = iniciarLectura('ajustes');
        const cargarDato = async <T,>(nombre: string, request: Promise<T>, fallback: T): Promise<T> => {
            let timeoutId: ReturnType<typeof setTimeout> | undefined;
            try {
                const timeout = new Promise<T>((_resolve, reject) => {
                    timeoutId = setTimeout(() => reject(new Error(`Timeout cargando ${nombre} despues de 15000 ms`)), 15000);
                });
                return await Promise.race([request, timeout]);
            }
            catch {
                return fallback;
            }
            finally {
                if (timeoutId)
                    clearTimeout(timeoutId);
            }
        };
        try {
            setLoading(true);
            const [configResp, bodegasResp, stockResp, ajustesResp, productosResp, tiposResp, unidadesResp, tiposUnidadResp, causalesResp, tiposProductoResp] = await Promise.all([
                cargarDato('config', inventarioService.obtenerConfig(), null),
                cargarDato('bodegas', inventarioService.listarBodegas(), []),
                cargarDato('stock', inventarioService.stockActual({ bodega: bodegaVistaStock || undefined, sku: stockFiltro.sku.trim() || undefined }), []),
                cargarDato('ajustes', ajustesPaginacion.cargar(ajusteFiltro), []),
                cargarDato('productos', productosService.listarProductosAdmin({ resumenInventario: true }), []),
                cargarDato('tipos-movimiento', inventarioService.listarTiposMovimientoAdmin(), []),
                cargarDato('unidades-medida', inventarioService.listarUnidadesMedidaAdmin(), []),
                cargarDato('tipos-unidad-medida', inventarioService.listarTiposUnidadMedida(), []),
                cargarDato('causales-ajuste', inventarioService.listarCausalesAjuste(), []),
                cargarDato('tipos-producto', productosService.listarTiposProducto(), []),
            ]);
            if (!vigente()) return;
            setConfig(configResp);
            setBodegas(bodegasResp);
            if (stockVigente()) setStockActual(stockResp);
            if (ajustesVigentes()) setAjustes(ajustesResp);
            repartirSkus(productosResp);
            setTiposMovimiento(tiposResp);
            setTiposProducto(tiposProductoResp);
            setUnidadesMedida(unidadesResp);
            setTiposUnidadMedida(tiposUnidadResp);
            aplicarMotivosDesdeCausales(causalesResp || []);
            setMovimientoForm((prev) => {
                const kardexEntrada = filtrarTiposMovimientoKardexEntrada(tiposResp);
                const seleccionValida = kardexEntrada.some((tipo) => idTipoMovimiento(tipo) === String(prev.tipoMovimientoConfigId || '').trim());
                const porDefecto = resolverTipoMovimientoKardexEntradaPorDefecto(tiposResp);
                const tipoMovimientoConfigId = seleccionValida
                    ? prev.tipoMovimientoConfigId
                    : porDefecto
                        ? idTipoMovimiento(porDefecto)
                        : '';
                const motivo = resolverMotivoPorTipo(causalesResp || [], tipoMovimientoConfigId);
                if (tipoMovimientoConfigId === prev.tipoMovimientoConfigId && motivo === prev.motivo)
                    return prev;
                return {
                    ...prev,
                    tipo: 'ENTRADA',
                    tipoMovimientoConfigId,
                    motivo,
                    motivoPersonalizado: '',
                };
            });
            if (!unidadesResp.some((unidad) => unidad.estado && unidad.codigo === skuForm.unidadMedida)) {
                const firstUnidad = unidadesResp.find((unidad) => unidad.estado);
                if (firstUnidad) {
                    setSkuForm((prev) => ({ ...prev, unidadMedida: firstUnidad.codigo }));
                }
            }
        }
        catch (error) {
            if (!vigente()) return;
            console.error('Error cargando inventario:', error);
            toast.error('No se pudo cargar el módulo de inventario.');
        }
        finally {
            if (vigente()) setLoading(false);
        }
    };
    const refreshOrdenesCompra = async (): Promise<void> => {
        const vigente = iniciarLectura('ordenes');
        const [ordenes] = await Promise.all([
            inventarioService.listarOrdenesCompraCompletas(),
            aplicarFiltroStock({ sku: stockFiltro.sku, bodega: bodegaVistaStock }, 50),
        ]);
        if (vigente()) setOrdenesCompra(ordenes);
    };
    const sincronizarTrasCambioComprobante = async (recepcionId: string): Promise<void> => {
        try {
            const [ordenes, comprobantes] = await Promise.all([
                inventarioService.listarOrdenesCompraCompletas(),
                inventarioService.listarComprobantesEntradaMovimientos(),
                aplicarFiltroStock({ sku: stockFiltro.sku, bodega: bodegaVistaStock }, 50),
            ]);
            setOrdenesCompra(ordenes);
            setComprobantesEntradaMov(comprobantes);

            setMovimientoForm((prev) => (prev.recepcionCompraId === recepcionId
                ? { ...prev, recepcionCompraId: '', recepcionLineaKey: '', sku: '', bodega: '', cantidad: '', costoUnitario: '' }
                : prev));
        }
        catch (error) {
            console.error('Error sincronizando datos tras anular/regenerar comprobante:', error);
        }
    };
    const refreshStockYKardex = async (): Promise<void> => {
        await aplicarFiltroStock({ sku: stockFiltro.sku, bodega: bodegaVistaStock }, 50);
    };
    const onOrdenEliminada = (id: string): void => {
        setOrdenesCompra((prev) => prev.filter((oc) => getOrdenCompraId(oc) !== id));
    };
    const onOrdenCreada = (orden: InventarioOrdenCompra): void => {
        setOrdenesCompra((prev) => [orden, ...prev]);
    };
    const onOrdenActualizadaEnPadre = (orden: InventarioOrdenCompra): void => {
        setOrdenesCompra((prev) => prev.map((oc) => (getOrdenCompraId(oc) === getOrdenCompraId(orden) ? orden : oc)));
    };
    useEffect(() => {
        void loadData();
    }, []);
    useEffect(() => {
        if (activeTab !== 'orden-compras' || loading)
            return;
        let cancelled = false;
        const run = async (): Promise<void> => {
            try {
                const [proveedoresResp, ordenesResp] = await Promise.all([
                    inventarioService.listarProveedoresCompra(),
                    inventarioService.listarOrdenesCompraCompletas(),
                ]);
                if (cancelled)
                    return;
                setProveedoresCompra(proveedoresResp);
                setOrdenesCompra(ordenesResp);
            }
            catch (error) {
                if (cancelled)
                    return;
                console.error('Error cargando catalogo de compras:', error);
                toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo cargar proveedores y ordenes de compra.');
            }
        };
        void run();
        return () => {
            cancelled = true;
        };
    }, [activeTab, loading]);
    useEffect(() => {
        if (activeTab !== 'movimientos' || loading)
            return;
        let cancelled = false;
        void Promise.all([
            inventarioService.listarProveedoresCompra(),
            inventarioService.listarOrdenesCompraCompletas(),
            inventarioService.listarComprobantesEntradaMovimientos(),
        ]).then(([proveedores, ordenes, comprobantes]) => {
            if (cancelled)
                return;
            setProveedoresCompra(proveedores);
            setOrdenesCompra(ordenes);
            setComprobantesEntradaMov(comprobantes);
        }).catch((error) => {
            if (!cancelled)
                console.error('Error cargando datos de movimientos:', error);
        });
        return () => { cancelled = true; };
    }, [activeTab, loading]);
    useEffect(() => {
        if (!inventarioMenuTabs.length)
            return;
        if (inventarioMenuTabs.some((t) => t.value === activeTab))
            return;
        setActiveTab(inventarioMenuTabs[0].value);
    }, [activeTab, inventarioMenuTabs]);
    const {
        productosSku,
        skusInactivos,
        repartirSkus,
        skuModalOpen,
        skuCatalogoOpen,
        setSkuCatalogoOpen,
        filtroEscaner,
        setFiltroEscaner,
        codigoEscaneadoDetalle,
        setCodigoEscaneadoDetalle,
        codigosRegistrados,
        setCodigosRegistrados,
        skuEditandoId,
        skuForm,
        setSkuForm,
        skuOptions,
        codigosBarrasExistentes,
        crearSku,
        abrirModalSkuCatalogo,
        handleCodigoEscaneado,
        abrirModalCrearSku,
        editarSkuCatalogo,
        cerrarModalSku,
        seleccionarSkuCatalogo,
        desactivarSkuCatalogo,
        reactivarSkuCatalogo,
        eliminarSkuCatalogo,
        eliminarSkusCatalogoMasivo,
        eliminarCodigoBarrasCatalogo,
        generarCodigoSkuCatalogo,
        generarCodigosMasivoSkuCatalogo,
        exportarCatalogoExcel,
        importarCatalogoExcel,
        refrescarCatalogoSku
    } = useInventarioSku({
        stockActual,
        setSaving,
        activeTab,
        stockFiltro,
        bodegaVistaStock,
        aplicarFiltroStock: (filtro) => aplicarFiltroStock(filtro),
        refrescarStockResumen,
        setMovimientoForm,
        puedeGestionarSku
    });

    const {
        tiposProducto,
        setTiposProducto,
        tipoProductoModalOpen,
        setTipoProductoModalOpen,
        tipoProductoDraft,
        setTipoProductoDraft,
        tipoProductoEditandoId,
        tipoModalOpen,
        setTipoModalOpen,
        tipoMovimientoDraft,
        setTipoMovimientoDraft,
        unidadModalOpen,
        setUnidadModalOpen,
        unidadMedidaDraft,
        setUnidadMedidaDraft,
        unidadDeleteTarget,
        setUnidadDeleteTarget,
        unidadDeleteBusy,
        tiposUnidadMedida,
        setTiposUnidadMedida,
        abrirModalTiposMovimiento,
        editarTipoMovimiento,
        guardarTipoMovimiento,
        abrirModalTipoProducto,
        crearTipoProductoInventario,
        editarTipoProductoInventario,
        cancelarEdicionTipoProducto,
        eliminarTipoProductoInventario,
        abrirModalUnidadMedida,
        editarUnidadMedida,
        guardarUnidadMedida,
        crearTipoUnidadMedida,
        inactivarUnidadMedida,
        confirmarEliminarUnidadMedida,
        eliminarTipoMovimiento
    } = useInventarioCatalogos({
        setSaving,
        setTiposMovimiento,
        setMovimientoForm,
        setSkuForm,
        setUnidadesMedida
    });

    const {
        bodegaForm,
        setBodegaForm,
        editingBodegaId,
        bodegaDeleteTarget,
        setBodegaDeleteTarget,
        bodegaDeleteBusy,
        bodegaDepartamentos,
        bodegaCiudades,
        iniciarEdicionBodega,
        cancelarEdicionBodega,
        guardarBodegaForm,
        confirmarEliminarBodega
    } = useInventarioBodegas({
        setSaving,
        setBodegas
    });

    const refreshAjustes = async (estado: EstadoAjuste | '' = ajusteFiltro): Promise<void> => {
        // Conserva la página actual (p. ej. al refrescar por socket); solo vuelve a la 1 si cambió el filtro.
        const vigente = iniciarLectura('ajustes');
        const filas = await ajustesPaginacion.cargar(estado);
        if (vigente()) setAjustes(filas);
    };
    const aplicarFiltroStock = async (filtro?: {
        sku?: string;
        bodega?: string;
    }, limit = 100): Promise<void> => {
        const vigente = iniciarLectura('stock');
        const sku = (filtro?.sku ?? stockFiltro.sku).trim();
        const bodega = (filtro?.bodega ?? bodegaVistaStock).trim();
        try {
            const [stockFiltrado, kardexData] = await Promise.all([
                inventarioService.stockActual({
                    bodega: bodega || undefined,
                    sku: sku || undefined,
                }),
                inventarioService.listarKardex({
                    sku: sku || undefined,
                    bodega: bodega || undefined,
                    limit,
                }),
            ]);
            if (!vigente()) return;
            setStockActual(stockFiltrado);
            setStockConsulta(sku ? inventarioCalculos.buildResumenStockConsulta(stockFiltrado, { sku }, bodega) : null);
            setKardex(kardexData, { sku: sku || undefined, bodega: bodega || undefined });
        }
        catch (error) {
            if (!vigente()) return;
            console.error('Error consultando stock:', error);
            toast.error('No se pudo consultar el stock.');
        }
    };
    useInventarioRealtime(async (evento) => {
        const scopes = new Set(evento.scopes || []);
        if (scopes.has('configuracion') || scopes.has('catalogos') || scopes.has('devoluciones')) {
            await loadData();
            return;
        }
        const tareas: Promise<unknown>[] = [];
        if (scopes.has('proveedores'))
            tareas.push(inventarioService.listarProveedoresCompra().then(setProveedoresCompra));
        const refrescaCompras = scopes.has('compras');
        if (refrescaCompras)
            tareas.push(refreshOrdenesCompra());
        else if (scopes.has('stock') || scopes.has('movimientos'))
            tareas.push(aplicarFiltroStock({ sku: stockFiltro.sku }));
        if (scopes.has('ajustes'))
            tareas.push(refreshAjustes());
        if (scopes.has('bodegas'))
            tareas.push(inventarioService.listarBodegas().then(setBodegas));
        if (scopes.has('comprobantes'))
            tareas.push(inventarioService.listarComprobantesEntradaMovimientos().then(setComprobantesEntradaMov));
        await Promise.all(tareas);
    });
    const consultarStock = async (): Promise<void> => {
        await aplicarFiltroStock({ sku: stockFiltro.sku.trim() });
    };
    const handleBodegaVistaStockChange = (bodega: string): void => {
        setBodegaVistaStock(bodega);
        void aplicarFiltroStock({ sku: stockFiltro.sku, bodega });
    };
    const guardarMonedaInventario = async (payload: MonedaInventarioConfig): Promise<void> => {
        try {
            setSaving(true);
            const data = await inventarioService.actualizarMonedaInventario(payload);
            setConfig(data);
            toast.success('Moneda de inventario actualizada.');
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la moneda de inventario.');
            throw error;
        }
        finally {
            setSaving(false);
        }
    };
    const guardarProveedorCompra = async (draft: InventarioProveedorDraft): Promise<void> => {
        let preparado: ReturnType<typeof inventarioCatalogos.prepararProveedorCompra>;
        try {
            preparado = inventarioCatalogos.prepararProveedorCompra(draft);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const created = await inventarioService.crearProveedorCompra(preparado);
            setProveedoresCompra((prev) => [...prev, created].sort((a, b) => a.nombre.localeCompare(b.nombre)));
            setProveedorModalOpen(false);
            toast.success('Proveedor registrado.');
        }
        catch (error) {
            console.error('Error creando proveedor:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo registrar el proveedor.');
        }
        finally {
            setSaving(false);
        }
    };
    const aplicarMotivosDesdeCausales = (causales: Awaited<ReturnType<typeof inventarioService.listarCausalesAjuste>>): void => {
        const motivosDesdeCausales = (causales || []).filter((c) => c.estado !== false).map((c) => ({
            codigo: c.codigo,
            nombre: c.nombre,
            descripcion: c.descripcion,
            tipoMovimientoId: c.tipoMovimientoId,
            tipoMovimiento: c.tipoMovimiento,
            tipoMovimientoReferenciaId: c.tipoMovimientoReferenciaId,
        }));
        setMotivosMovimiento(motivosDesdeCausales);
        const codigosValidos = new Set(motivosDesdeCausales.map((m) => m.codigo));
        setMovimientoForm((prev) => {
            const motivoRelacionado = resolverMotivoPorTipo(motivosDesdeCausales, prev.tipoMovimientoConfigId);
            if (motivoRelacionado === prev.motivo)
                return prev;
            if (motivoRelacionado)
                return { ...prev, motivo: motivoRelacionado, motivoPersonalizado: '' };
            if (!prev.motivo || codigosValidos.has(prev.motivo))
                return prev;
            return { ...prev, motivo: '', motivoPersonalizado: '' };
        });
    };
    const recargarMotivosMovimiento = async (): Promise<void> => {
        const causales = await inventarioService.listarCausalesAjuste();
        aplicarMotivosDesdeCausales(causales);
    };
    const abrirModalCausalesMotivo = (): void => {
        setCausalMotivoModalOpen(true);
    };
    const abrirModalKardexControlDuplicado = (): void => {
        setKardexOmitirControlDuplicadoDraft(config?.kardex?.omitirControlDuplicado === true);
        setKardexControlModalOpen(true);
    };
    const abrirAyudaKardexControlDuplicado = (): void => {
        setKardexControlAyudaOpen(true);
    };
    const guardarConfigKardexControlDuplicado = async (): Promise<void> => {
        setSaving(true);
        try {
            const data = await inventarioService.actualizarConfigKardex({
                omitirControlDuplicado: kardexOmitirControlDuplicadoDraft,
            });
            setConfig(data);
            setKardexControlModalOpen(false);
            toast.success(kardexOmitirControlDuplicadoDraft
                ? 'Control de duplicados desactivado (omitir = true).'
                : 'Control de duplicados activo (omitir = false).');
        }
        catch (error) {
            console.error('Error guardando config kardex:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la configuración.');
        }
        finally {
            setSaving(false);
        }
    };
    useBarcodeScanner(handleCodigoEscaneado);
    const onProveedorActualizado = (proveedor: InventarioProveedor): void => {
        const id = String(proveedor._id || proveedor.iud || '');
        setProveedoresCompra((prev) => prev
            .map((item) => String(item._id || item.iud || '') === id ? proveedor : item)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
    };
    const onProveedorEliminado = (id: string): void => {
        setProveedoresCompra((prev) => prev.filter((item) => String(item._id || item.iud || '') !== id));
    };
    const getTipoMovimientoLabel = (mov: InventarioMovimiento): string => {
        const config = mov.tipoMovimientoConfigId;
        if (typeof config === 'object' && config?.nombre) {
            return config.codigo === 'SALIDA_VENTA_CARRITO'
                ? `${config.nombre} (Pipeline B)`
                : config.nombre;
        }
        const documentoTipo = String(mov.documentoRelacionado?.tipo || '').toUpperCase();
        if (mov.tipoMovimiento === 'ENTRADA' && (mov.motivo === 'COMPRA' || documentoTipo === 'COMPROBANTE_ENTRADA')) {
            return 'Entrada por compra';
        }
        if (mov.tipoMovimiento === 'SALIDA' && ['VENTA_CARRITO', 'WOMPI_VENTA_CARRITO'].includes(documentoTipo)) {
            return 'Salida por venta de carrito';
        }
        return mov.tipoMovimiento;
    };
    const handleStockSkuChange = useCallback((sku: string): void => {
        setStockFiltro((prev) => (prev.sku === sku ? prev : { ...prev, sku }));
    }, []);
    return {
        refrescarCatalogoSku,
        user,
        realtimeConnected,
        inventarioMenuTabs,
        loadingInventarioTabs,
        loading,
        saving,
        config,
        bodegas,
        stockActual,
        productosSku,
        skusInactivos,
        repartirSkus,
        tiposMovimiento,
        tiposProducto,
        tipoProductoModalOpen,
        setTipoProductoModalOpen,
        tipoProductoDraft,
        setTipoProductoDraft,
        tipoProductoEditandoId,
        unidadesMedida,
        kardex,
        paginacionKardex,
        ajustes,
        stockConsulta,
        stockFiltro,
        bodegaVistaStock,
        bodegaForm,
        setBodegaForm,
        editingBodegaId,
        bodegaDeleteTarget,
        setBodegaDeleteTarget,
        bodegaDeleteBusy,
        bodegaDepartamentos,
        bodegaCiudades,
        movimientoForm,
        setMovimientoForm,
        ajusteForm,
        setAjusteForm,
        ajusteFiltro,
        setAjusteFiltro,
        activeTab,
        setActiveTab,
        skuModalOpen,
        skuCatalogoOpen,
        setSkuCatalogoOpen,
        filtroEscaner,
        setFiltroEscaner,
        codigoEscaneadoDetalle,
        setCodigoEscaneadoDetalle,
        codigosRegistrados,
        setCodigosRegistrados,
        skuEditandoId,
        skuForm,
        setSkuForm,
        tipoModalOpen,
        setTipoModalOpen,
        kardexControlModalOpen,
        setKardexControlModalOpen,
        kardexControlAyudaOpen,
        setKardexControlAyudaOpen,
        kardexOmitirControlDuplicadoDraft,
        setKardexOmitirControlDuplicadoDraft,
        tipoMovimientoDraft,
        setTipoMovimientoDraft,
        unidadModalOpen,
        setUnidadModalOpen,
        unidadMedidaDraft,
        setUnidadMedidaDraft,
        unidadDeleteTarget,
        setUnidadDeleteTarget,
        unidadDeleteBusy,
        tiposUnidadMedida,
        proveedoresCompra,
        proveedorModalOpen,
        setProveedorModalOpen,
        ordenCompraModalOpen,
        ordenEditando,
        ordenesCompra,
        motivosMovimiento,
        comprobantesEntradaMov,
        comprobanteVistaOpen,
        setComprobanteVistaOpen,
        comprobanteVistaId,
        setComprobanteVistaId,
        reporteKardexOpen,
        setReporteKardexOpen,
        reporteKardexRecepcionId,
        setReporteKardexRecepcionId,
        causalMotivoModalOpen,
        setCausalMotivoModalOpen,
        estadosMovimientoModalOpen,
        setEstadosMovimientoModalOpen,
        comprobanteEntradaOpen,
        setComprobanteEntradaOpen,
        comprobanteEntradaData,
        setComprobanteEntradaData,
        comprobanteEntradaDoc,
        setComprobanteEntradaDoc,
        confirmandoComprobanteIds,
        handleOrdenCompraModalChange,
        abrirNuevaOrdenCompra,
        abrirEditarOrdenCompra,
        resumen,
        bodegaOptions,
        skuOptions,
        codigosBarrasExistentes,
        nombreCorporativoImpresion,
        puedeGestionarSku,
        esUsuarioTenantSuperAdmin,
        tiposMovimientoActivos,
        tiposMovimientoEntradaActivos,
        sumSubtotalOrdenCompra,
        recargarComprobantesEntrada,
        confirmarComprobanteMovimiento,
        seleccionarLineaComprobanteSalida,
        seleccionarLineaComprobanteEntradaCompra,
        seleccionarLineaOrdenCompraMovimiento,
        loadData,
        refreshOrdenesCompra,
        sincronizarTrasCambioComprobante,
        refreshStockYKardex,
        onOrdenEliminada,
        onOrdenCreada,
        onOrdenActualizadaEnPadre,
        refreshAjustes,
        paginacionAjustes: {
            pagina: ajustesPaginacion.pagina,
            tamanoPagina: ajustesPaginacion.tamano,
            total: ajustesPaginacion.total,
            filas: ajustes.length,
            cargando: ajustesPaginacion.cargando,
            onPaginaChange: (pagina: number): void => { void ajustesPaginacion.cargar(ajusteFiltro, pagina).then(setAjustes); },
            onTamanoChange: (tamano: number): void => { void ajustesPaginacion.cargar(ajusteFiltro, 1, tamano).then(setAjustes); },
        },
        consultarStock,
        handleBodegaVistaStockChange,
        guardarMonedaInventario,
        iniciarEdicionBodega,
        cancelarEdicionBodega,
        guardarBodegaForm,
        confirmarEliminarBodega,
        guardarProveedorCompra,
        registrarMovimiento,
        solicitarAjuste,
        cambiarEstadoAjuste,
        crearSku,
        recargarMotivosMovimiento,
        abrirModalTiposMovimiento,
        abrirModalCausalesMotivo,
        abrirModalKardexControlDuplicado,
        abrirAyudaKardexControlDuplicado,
        guardarConfigKardexControlDuplicado,
        abrirModalSkuCatalogo,
        abrirModalCrearSku,
        editarSkuCatalogo,
        cerrarModalSku,
        seleccionarSkuCatalogo,
        desactivarSkuCatalogo,
        reactivarSkuCatalogo,
        eliminarSkuCatalogo,
        onProveedorActualizado,
        onProveedorEliminado,
        eliminarSkusCatalogoMasivo,
        eliminarCodigoBarrasCatalogo,
        generarCodigoSkuCatalogo,
        generarCodigosMasivoSkuCatalogo,
        exportarCatalogoExcel,
        importarCatalogoExcel,
        editarTipoMovimiento,
        guardarTipoMovimiento,
        abrirModalTipoProducto,
        crearTipoProductoInventario,
        editarTipoProductoInventario,
        cancelarEdicionTipoProducto,
        eliminarTipoProductoInventario,
        abrirModalUnidadMedida,
        editarUnidadMedida,
        guardarUnidadMedida,
        crearTipoUnidadMedida,
        inactivarUnidadMedida,
        confirmarEliminarUnidadMedida,
        getTipoMovimientoLabel,
        eliminarTipoMovimiento,
        handleStockSkuChange,
        registrandoMovimientoActual,
    };
}
