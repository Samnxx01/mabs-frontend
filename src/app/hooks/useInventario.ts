import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
/** @module Estado, efectos y coordinacion visual del inventario. Las reglas y calculos viven en services/inventario. */
import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { useInventarioRealtime } from "@/app/hooks/inventario/useInventarioRealtime";
import { useAjustesPaginados } from "@/app/hooks/inventario/useAjustesPaginados";
import { useListadoPaginado } from "@/app/hooks/useListadoPaginado";
import { useInventarioTarjetasDinamicas } from "@/app/hooks/inventario/useInventarioTarjetasDinamicas";
import { useBarcodeScanner } from "@/app/hooks/useBarcodeScanner";
import { useAuth } from "@/app/providers/AuthProvider";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import { getSeguridadListarPaisesDepartamentosCiudades } from "@/app/services/admin/inventarioService";
import { generarCodigoBarrasDesdeSkú, getProductoId, normalizarCodigoBarrasAlfanumerico } from "@/app/services/inventario/inventarioBarcodeService";
import * as inventarioCalculos from "@/app/services/inventario/inventarioCalculosService";
import { BodegaFormState, MovimientoForm, ajusteInicial, bodegaFormVacio, getBodegaId, movimientoInicial, resolverMotivoPorTipo, skuFormInicial, tipoMovimientoDraftInicial, unidadMedidaDraftInicial } from "@/app/services/inventario/inventarioFormulariosService";
import * as movimientoDominio from "@/app/services/inventario/inventarioMovimientosService";
import { ErrorMovimientoInventario, prepararMovimientoInventario } from "@/app/services/inventario/inventarioMovimientosService";
import { prepararSkuInventario } from "@/app/services/inventario/inventarioSkuService";
import { filtrarTiposMovimientoKardexEntrada, idTipoMovimiento, resolverIdTipoEntradaCompra, resolverTipoMovimientoKardexEntradaPorDefecto } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import { getOrdenCompraId } from "@/app/services/inventario/ordenCompraIdUtils";
import inventarioService, { type AjusteInventario, type AjustePayload, type BodegaInventario, type ComprobanteEntradaAjuste, type EstadoAjuste, type InventarioConfig, type InventarioMotivoMovimiento, type InventarioMovimiento, type InventarioOrdenCompra, type InventarioProveedor, type InventarioSaldo, type InventarioTipoMovimiento, type InventarioTipoUnidadMedida, type InventarioUnidadMedida, type MonedaInventarioConfig, type RecepcionOrdenCompraResponse, type StockActualItem, getAjusteInventarioId } from "@/app/services/inventarioService";
import productosService, { type BackendProducto, type BackendTipoProducto, type TipoProductoPayload } from "@/app/services/productosService";
import type { DocumentoSoporte, InventarioProveedorDraft, SkuForm, TipoMovimientoDraft, TipoProductoDraft, UnidadMedidaDraft } from "@/app/types/inventarioProductosPresentacion";
import { FLUJO_COMPRAS_PASOS, mensajeErrorComprasInventario } from "@/app/utils/inventarioComprasMensajes";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
type GeoDepartamentoRow = {
    departamentoId: string;
    nombre_Departamento?: string;
    ciudades?: Array<{
        ciudadId: string;
        nombre_ciudad: string;
    }>;
};
export type InventarioPageProps = {
    /** Rutas dinámicas que deben abrir una pestaña concreta al montar (p. ej. wrapper `InventarioOrdenComprasTab.tsx`). */
    initialActiveTab?: InventarioTabValue;
};
/** @module Vista de Inventario. Renderiza el contrato del hook y conecta eventos visuales. */
export function useInventario(props: InventarioPageProps = {}) {
    const { initialActiveTab } = props;
    const { user } = useAuth();
    const realtimeConnected = useRealtimeConnectionStatus();
    const { menuTabs: inventarioMenuTabs, loading: loadingInventarioTabs } = useInventarioTarjetasDinamicas(user);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [registrandoMovimientoIds, setRegistrandoMovimientoIds] = useState<Set<string>>(new Set());
    const [config, setConfig] = useState<InventarioConfig | null>(null);
    const [bodegas, setBodegas] = useState<BodegaInventario[]>([]);
    const [stockActual, setStockActual] = useState<StockActualItem[]>([]);
    const [productosSku, setProductosSku] = useState<BackendProducto[]>([]);
    const [skusInactivos, setSkusInactivos] = useState<BackendProducto[]>([]);
    const repartirSkus = (lista: BackendProducto[]): void => {
        const conSku = lista.filter((producto) => Boolean(producto.sku));
        const esActivo = (producto: BackendProducto): boolean => producto.estadoProducto !== false && String(producto.estadoCatalogo || '').toUpperCase() === 'ACTIVO';
        setProductosSku(conSku.filter(esActivo));
        setSkusInactivos(conSku.filter((producto) => !esActivo(producto)));
    };
    const [tiposMovimiento, setTiposMovimiento] = useState<InventarioTipoMovimiento[]>([]);
    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);
    const [tipoProductoModalOpen, setTipoProductoModalOpen] = useState(false);
    const [tipoProductoDraft, setTipoProductoDraft] = useState<TipoProductoDraft>({ nombre: '', codigo: '' });
    const [tipoProductoEditandoId, setTipoProductoEditandoId] = useState<string | null>(null);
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
    const [bodegaForm, setBodegaForm] = useState<BodegaFormState>(bodegaFormVacio);
    const [editingBodegaId, setEditingBodegaId] = useState<string | null>(null);
    const [bodegaDeleteTarget, setBodegaDeleteTarget] = useState<BodegaInventario | null>(null);
    const [bodegaDeleteBusy, setBodegaDeleteBusy] = useState(false);
    const [bodegaDepartamentos, setBodegaDepartamentos] = useState<GeoDepartamentoRow[]>([]);
    const [bodegaCiudades, setBodegaCiudades] = useState<Array<{
        ciudadId: string;
        nombre_ciudad: string;
    }>>([]);
    const [movimientoForm, setMovimientoForm] = useState<MovimientoForm>(movimientoInicial);
    const [ajusteForm, setAjusteForm] = useState<AjustePayload>(ajusteInicial);
    const [ajusteFiltro, setAjusteFiltro] = useState<EstadoAjuste | ''>('');
    const [activeTab, setActiveTab] = useState<InventarioTabValue>(() => {
        const t = initialActiveTab ?? 'stock';
        if (t === 'config')
            return 'stock';
        return t;
    });
    const [skuModalOpen, setSkuModalOpen] = useState(false);
    const [skuCatalogoOpen, setSkuCatalogoOpen] = useState(false);
    const [filtroEscaner, setFiltroEscaner] = useState('');
    const [codigoEscaneadoDetalle, setCodigoEscaneadoDetalle] = useState<string | null>(null);
    const [codigosRegistrados, setCodigosRegistrados] = useState<Set<string>>(new Set());
    const [skuEditandoId, setSkuEditandoId] = useState<string | null>(null);
    const [skuForm, setSkuForm] = useState<SkuForm>(skuFormInicial);
    const [tipoModalOpen, setTipoModalOpen] = useState(false);
    const [kardexControlModalOpen, setKardexControlModalOpen] = useState(false);
    const [kardexControlAyudaOpen, setKardexControlAyudaOpen] = useState(false);
    const [kardexOmitirControlDuplicadoDraft, setKardexOmitirControlDuplicadoDraft] = useState(false);
    const [tipoMovimientoDraft, setTipoMovimientoDraft] = useState<TipoMovimientoDraft>(tipoMovimientoDraftInicial);
    const [unidadModalOpen, setUnidadModalOpen] = useState(false);
    const [unidadMedidaDraft, setUnidadMedidaDraft] = useState<UnidadMedidaDraft>(unidadMedidaDraftInicial);
    const [unidadDeleteTarget, setUnidadDeleteTarget] = useState<InventarioUnidadMedida | null>(null);
    const [unidadDeleteBusy, setUnidadDeleteBusy] = useState(false);
    const [tiposUnidadMedida, setTiposUnidadMedida] = useState<InventarioTipoUnidadMedida[]>([]);
    const [proveedoresCompra, setProveedoresCompra] = useState<InventarioProveedor[]>([]);
    const [proveedorModalOpen, setProveedorModalOpen] = useState(false);
    const [ordenCompraModalOpen, setOrdenCompraModalOpen] = useState(false);
    const [ordenEditando, setOrdenEditando] = useState<InventarioOrdenCompra | null>(null);
    const [ordenesCompra, setOrdenesCompra] = useState<InventarioOrdenCompra[]>([]);
    const [motivosMovimiento, setMotivosMovimiento] = useState<InventarioMotivoMovimiento[]>([]);
    const [comprobantesEntradaMov, setComprobantesEntradaMov] = useState<ComprobanteEntradaAjuste[]>([]);
    const [comprobanteVistaOpen, setComprobanteVistaOpen] = useState(false);
    const [comprobanteVistaId, setComprobanteVistaId] = useState<string | null>(null);
    const [reporteKardexOpen, setReporteKardexOpen] = useState(false);
    const [reporteKardexRecepcionId, setReporteKardexRecepcionId] = useState<string | null>(null);
    const [causalMotivoModalOpen, setCausalMotivoModalOpen] = useState(false);
    const [estadosMovimientoModalOpen, setEstadosMovimientoModalOpen] = useState(false);
    const [comprobanteEntradaOpen, setComprobanteEntradaOpen] = useState(false);
    const [comprobanteEntradaData, setComprobanteEntradaData] = useState<RecepcionOrdenCompraResponse | null>(null);
    const [comprobanteEntradaDoc, setComprobanteEntradaDoc] = useState<DocumentoSoporte | null>(null);
    const [confirmandoComprobanteIds, setConfirmandoComprobanteIds] = useState<Set<string>>(new Set());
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
    const resolverStockKardexSku = (sku: string, filas: StockActualItem[] = stockActual) => inventarioCalculos.resolverStockKardexSku(sku, filas);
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
    const skuOptions = useMemo(() => productosSku
        .filter((producto) => producto.sku)
        .sort((a, b) => String(a.sku).localeCompare(String(b.sku))), [productosSku]);
    const codigosBarrasExistentes = useMemo(() => productosSku
        .map((producto) => normalizarCodigoBarrasAlfanumerico(String(producto.codigoBarras || '')))
        .filter(Boolean), [productosSku]);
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
    const recargarComprobantesEntrada = async (): Promise<void> => {
        try {
            const data = await inventarioService.listarComprobantesEntradaMovimientos();
            setComprobantesEntradaMov(data);
            toast.success('Lista de comprobantes actualizada.');
        }
        catch (error) {
            console.error('Error recargando comprobantes:', error);
            toast.error('No se pudieron cargar los comprobantes de entrada.');
        }
    };
    const confirmarComprobanteMovimiento = async (recepcionId: string): Promise<void> => {
        const id = String(recepcionId || '').trim();
        if (!id) {
            toast.error('Selecciona un comprobante de entrada.');
            return;
        }
        if (confirmandoComprobanteIds.has(id)) {
            toast.info('Este comprobante ya se está confirmando.');
            return;
        }
        // Número legible (REC-000010) para los toasts — el id es un ObjectId interno, no algo
        // que el usuario reconozca. Se toma del listado ya cargado; si no está ahí (o cambia al
        // confirmar), se reemplaza por el que devuelva el propio backend.
        const numeroLegible = comprobantesEntradaMov.find((c) => c.recepcionId === id)?.numeroRecepcion || id;
        // Confirmar asigna el comprobante contable (secuencia propia compartida entre TODOS los
        // comprobantes) — si hay otra confirmación en curso puede tardar un momento en tomar su
        // turno. Cerramos el modal ya y avisamos por toast al terminar, en vez de dejar al
        // usuario bloqueado esperando: así puede abrir y confirmar otro comprobante mientras
        // este sigue en segundo plano (mismo patrón que confirmar orden de compra).
        setComprobanteVistaOpen(false);
        setConfirmandoComprobanteIds((prev) => new Set(prev).add(id));
        const toastId = toast.loading(`Confirmando comprobante ${numeroLegible}...`);
        try {
            // Solo confirma el comprobante (comprobante contable). El kardex físico es un
            // subproceso aparte: se registra con el botón "Registrar en kardex" del formulario
            // de movimiento (endpoint /kardex, no este /confirmar).
            const data = await inventarioService.confirmarRecepcionOrdenCompra(id);
            const comprobantesActualizados = await inventarioService.listarComprobantesEntradaMovimientos();
            setComprobantesEntradaMov(comprobantesActualizados);
            const numeroConfirmado = data?.recepcion?.numeroRecepcion || numeroLegible;
            const contable = data?.comprobanteContable;
            toast.update(toastId, {
                render: contable?.numero
                    ? `Comprobante ${numeroConfirmado} confirmado. Contable ${contable.tipo || 'COMPROBANTE_ENTRADA'} - ${contable.numero}. Registra la entrada física en kardex desde Movimientos.`
                    : (data?.msg || `Comprobante ${numeroConfirmado} confirmado. Registra la entrada física en kardex desde Movimientos.`),
                type: 'success',
                isLoading: false,
                autoClose: 9000,
            });
        }
        catch (error) {
            console.error('Error confirmando comprobante desde movimientos:', error);
            toast.update(toastId, {
                render: mensajeErrorComprasInventario(error, `No se pudo confirmar el comprobante ${numeroLegible}.`),
                type: 'error',
                isLoading: false,
                autoClose: 10000,
            });
        }
        finally {
            setConfirmandoComprobanteIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }
    };
    const seleccionarLineaComprobanteSalida = (recepcionCompraId: string, lineaKey: string): void => {
        const comprobante = comprobantesEntradaMov.find((c) => c.recepcionId === recepcionCompraId);
        const linea = comprobante?.items.find((item) => (item.lineaKey || `${item.sku}::${item.bodega}`) === lineaKey);
        const doc = comprobante?.documentoSoporte;
        if (!comprobante || !linea) {
            setMovimientoForm((prev) => ({
                ...prev,
                recepcionCompraId,
                recepcionLineaKey: lineaKey,
                sku: '',
                bodega: '',
                cantidad: '',
                costoUnitario: '',
                documentoTipo: doc?.tipo || 'RECEPCION_OC',
                documentoNumero: doc?.numero || comprobante?.numeroRecepcion || '',
            }));
            return;
        }
        const disponible = Number(linea.disponibleKardex || 0);
        setMovimientoForm((prev) => ({
            ...prev,
            recepcionCompraId,
            recepcionLineaKey: lineaKey,
            sku: linea.sku,
            bodega: linea.bodega,
            cantidad: disponible > 0 ? String(disponible) : '',
            costoUnitario: String(linea.costoPromedioKardex ?? linea.costoUnitario ?? ''),
            documentoTipo: doc?.tipo || 'RECEPCION_OC',
            documentoNumero: doc?.numero || comprobante.numeroRecepcion,
        }));
    };
    const seleccionarLineaComprobanteEntradaCompra = (recepcionCompraId: string, lineaKey: string): void => {
        const comprobante = comprobantesEntradaMov.find((c) => c.recepcionId === recepcionCompraId);
        const linea = comprobante?.items.find((item) => (item.lineaKey || `${item.sku}::${item.bodega}`) === lineaKey);
        const doc = comprobante?.documentoSoporte;
        const tipoEntradaCompraId = resolverIdTipoEntradaCompra(tiposMovimientoEntradaActivos);
        if (!comprobante || !linea) {
            setMovimientoForm((prev) => ({
                ...prev,
                ordenCompraId: '',
                ordenCompraItemIndex: '',
                recepcionCompraId,
                recepcionLineaKey: lineaKey,
                sku: '',
                bodega: '',
                cantidad: '',
                costoUnitario: '',
                motivo: resolverMotivoPorTipo(motivosMovimiento, tipoEntradaCompraId || prev.tipoMovimientoConfigId),
                tipo: 'ENTRADA',
                tipoMovimientoConfigId: tipoEntradaCompraId || prev.tipoMovimientoConfigId,
                documentoTipo: doc?.tipo || 'RECEPCION_OC',
                documentoNumero: doc?.numero || comprobante?.numeroRecepcion || '',
            }));
            return;
        }
        setMovimientoForm((prev) => ({
            ...prev,
            ordenCompraId: '',
            ordenCompraItemIndex: '',
            recepcionCompraId,
            recepcionLineaKey: lineaKey,
            tipo: 'ENTRADA',
            tipoMovimientoConfigId: tipoEntradaCompraId || prev.tipoMovimientoConfigId,
            sku: linea.sku,
            bodega: linea.bodega,
            cantidad: String(Number(linea.cantidadRecibida || 0) || ''),
            costoUnitario: String(linea.costoUnitario ?? ''),
            motivo: resolverMotivoPorTipo(motivosMovimiento, tipoEntradaCompraId || prev.tipoMovimientoConfigId),
            documentoTipo: doc?.tipo || 'RECEPCION_OC',
            documentoNumero: doc?.numero || comprobante.numeroRecepcion,
        }));
    };
    const seleccionarLineaOrdenCompraMovimiento = (ordenCompraId: string, itemIndexText: string): void => {
        const orden = ordenesCompra.find((oc) => getOrdenCompraId(oc) === ordenCompraId);
        const itemIndex = Number(itemIndexText);
        const item = orden?.items?.[itemIndex];
        const documentoNumero = orden?.numeroRemision?.trim() || orden?.numeroFacturaElectronico?.trim() || orden?.numeroOrden || '';
        if (!orden || !item || !Number.isInteger(itemIndex)) {
            setMovimientoForm((prev) => ({
                ...prev,
                ordenCompraId,
                ordenCompraItemIndex: itemIndexText,
                sku: '',
                bodega: '',
                cantidad: '',
                costoUnitario: '',
                motivo: resolverMotivoPorTipo(motivosMovimiento, prev.tipoMovimientoConfigId),
                documentoTipo: 'RECEPCION_OC',
                documentoNumero,
            }));
            return;
        }
        const pendiente = Math.max(0, Number(item.cantidadOrdenada || 0) - Number(item.cantidadRecibida || 0));
        const cantidadReferencia = pendiente > 0
            ? pendiente
            : Number((item as any).cantidadRecibida || 0) || Number(item.cantidadOrdenada || 0);
        const costoUnitarioCalculado = calcularCostoUnitarioOrdenCompra(item);
        setMovimientoForm((prev) => ({
            ...prev,
            ordenCompraId,
            ordenCompraItemIndex: itemIndexText,
            tipo: 'ENTRADA',
            sku: item.sku,
            bodega: item.bodega,
            cantidad: cantidadReferencia > 0 ? String(cantidadReferencia) : '',
            costoUnitario: String(costoUnitarioCalculado),
            motivo: resolverMotivoPorTipo(motivosMovimiento, prev.tipoMovimientoConfigId),
            documentoTipo: 'RECEPCION_OC',
            documentoNumero,
        }));
    };
    const loadData = async (): Promise<void> => {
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
            const [configResp, bodegasResp, stockResp, ajustesResp, productosResp, tiposResp, unidadesResp, tiposUnidadResp, proveedoresResp, ordenesResp, causalesResp, comprobantesEntradaResp, tiposProductoResp] = await Promise.all([
                cargarDato('config', inventarioService.obtenerConfig(), null),
                cargarDato('bodegas', inventarioService.listarBodegas(), []),
                cargarDato('stock', inventarioService.stockActual(), []),
                cargarDato('ajustes', ajustesPaginacion.cargar(ajusteFiltro), []),
                cargarDato('productos', productosService.listarProductosAdmin({ resumenInventario: true }), []),
                cargarDato('tipos-movimiento', inventarioService.listarTiposMovimientoAdmin(), []),
                cargarDato('unidades-medida', inventarioService.listarUnidadesMedidaAdmin(), []),
                cargarDato('tipos-unidad-medida', inventarioService.listarTiposUnidadMedida(), []),
                Promise.resolve([]),
                Promise.resolve([]),
                cargarDato('causales-ajuste', inventarioService.listarCausalesAjuste(), []),
                Promise.resolve([]),
                cargarDato('tipos-producto', productosService.listarTiposProducto(), []),
            ]);
            setConfig(configResp);
            setBodegas(bodegasResp);
            setStockActual(stockResp);
            setAjustes(ajustesResp);
            repartirSkus(productosResp);
            setTiposMovimiento(tiposResp);
            setTiposProducto(tiposProductoResp);
            setUnidadesMedida(unidadesResp);
            setTiposUnidadMedida(tiposUnidadResp);
            setProveedoresCompra(proveedoresResp);
            setOrdenesCompra(ordenesResp);
            aplicarMotivosDesdeCausales(causalesResp || []);
            setComprobantesEntradaMov(comprobantesEntradaResp || []);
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
            console.error('Error cargando inventario:', error);
            toast.error('No se pudo cargar el módulo de inventario.');
        }
        finally {
            setLoading(false);
        }
    };
    const refreshOrdenesCompra = async (): Promise<void> => {
        const [ordenes, stock, kardexActualizado] = await Promise.all([
            inventarioService.listarOrdenesCompraCompletas(),
            inventarioService.stockActual(),
            inventarioService.listarKardex({ limit: 50 }),
        ]);
        setOrdenesCompra(ordenes);
        setStockActual(stock);
        setKardex(kardexActualizado);
    };
    const sincronizarTrasCambioComprobante = async (recepcionId: string): Promise<void> => {
        try {
            const [ordenes, comprobantes, stock, kardexActualizado] = await Promise.all([
                inventarioService.listarOrdenesCompraCompletas(),
                inventarioService.listarComprobantesEntradaMovimientos(),
                inventarioService.stockActual(),
                inventarioService.listarKardex({ limit: 50 }),
            ]);
            setOrdenesCompra(ordenes);
            setComprobantesEntradaMov(comprobantes);
            setStockActual(stock);
            setKardex(kardexActualizado);
            setMovimientoForm((prev) => (prev.recepcionCompraId === recepcionId
                ? { ...prev, recepcionCompraId: '', recepcionLineaKey: '', sku: '', bodega: '', cantidad: '', costoUnitario: '' }
                : prev));
        }
        catch (error) {
            console.error('Error sincronizando datos tras anular/regenerar comprobante:', error);
        }
    };
    const refreshStockYKardex = async (): Promise<void> => {
        const [stock, kardexActualizado] = await Promise.all([
            inventarioService.stockActual(),
            inventarioService.listarKardex({ limit: 50 }),
        ]);
        setStockActual(stock);
        setKardex(kardexActualizado);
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
    useEffect(() => {
        const loadGeo = async (): Promise<void> => {
            try {
                const location = await getSeguridadListarPaisesDepartamentosCiudades();
                setBodegaDepartamentos((location?.departamentos || []) as GeoDepartamentoRow[]);
            }
            catch (error) {
                console.error('Error cargando departamentos:', error);
                toast.error('No se pudo cargar el catálogo de departamentos y ciudades.');
            }
        };
        void loadGeo();
    }, []);
    useEffect(() => {
        if (!bodegaForm.depId) {
            setBodegaCiudades([]);
            return;
        }
        const dep = bodegaDepartamentos.find((d) => String(d.departamentoId) === String(bodegaForm.depId));
        setBodegaCiudades(dep?.ciudades ?? []);
    }, [bodegaForm.depId, bodegaDepartamentos]);
    const refreshAjustes = async (estado: EstadoAjuste | '' = ajusteFiltro): Promise<void> => {
        // Conserva la página actual (p. ej. al refrescar por socket); solo vuelve a la 1 si cambió el filtro.
        setAjustes(await ajustesPaginacion.cargar(estado));
    };
    const buildResumenStockConsulta = (filas: StockActualItem[]) => inventarioCalculos.buildResumenStockConsulta(filas, stockFiltro, bodegaVistaStock);
    const aplicarFiltroStock = async (filtro?: {
        sku?: string;
    }): Promise<void> => {
        const sku = (filtro?.sku ?? stockFiltro.sku).trim();
        const bodega = bodegaVistaStock.trim();
        try {
            const [stockFiltrado, kardexData] = await Promise.all([
                inventarioService.stockActual({
                    bodega: bodega || undefined,
                    sku: sku || undefined,
                }),
                inventarioService.listarKardex({
                    sku: sku || undefined,
                    bodega: bodega || undefined,
                    limit: 100,
                }),
            ]);
            setStockActual(stockFiltrado);
            setStockConsulta(sku ? buildResumenStockConsulta(stockFiltrado) : null);
            setKardex(kardexData, { sku: sku || undefined, bodega: bodega || undefined });
        }
        catch (error) {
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
        void aplicarFiltroStock({ sku: stockFiltro.sku });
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
    /**
     * Bodegas: pasa una bodega de la lista al formulario. Sin peticiones; avisa si no trae identificador.
     */
    const iniciarEdicionBodega = (doc: BodegaInventario): void => {
        const id = getBodegaId(doc);
        if (!id) {
            toast.error('La bodega no tiene un ID válido para editar. Actualiza la lista e intenta nuevamente.');
            return;
        }
        setEditingBodegaId(id);
        const principalId = doc.ciudadId || '';
        const extras = (doc.municipiosSubnodo ?? [])
            .map((m) => m.ciudadId)
            .filter((id) => String(id) !== String(principalId));
        setBodegaForm({
            nombre: doc.nombre,
            descripcion: doc.descripcion || '',
            depId: doc.departamentoId || '',
            ciudadId: principalId,
            municipiosExtra: extras,
            estado: doc.estado !== false,
        });
    };
    /**
     * Bodegas: vacía el formulario y sale de edición. Sin peticiones.
     */
    const cancelarEdicionBodega = (): void => {
        setEditingBodegaId(null);
        setBodegaForm(bodegaFormVacio());
    };
    /**
     * Bodegas: valida con prepararBodegaInventario y crea (POST /api/inventario/bodegas) o actualiza (PUT .../{id}).
     * Actualiza la lista local ordenada por nombre sin volver a pedirla; estado `saving`.
     */
    const guardarBodegaForm = async (): Promise<void> => {
        let municipiosPayload: ReturnType<typeof inventarioCatalogos.prepararBodegaInventario>;
        try {
            municipiosPayload = inventarioCatalogos.prepararBodegaInventario(bodegaForm, bodegaCiudades);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            if (editingBodegaId) {
                const updated = await inventarioService.actualizarBodega(editingBodegaId, {
                    nombre: bodegaForm.nombre.trim(),
                    descripcion: bodegaForm.descripcion,
                    departamentoId: bodegaForm.depId,
                    ciudadId: bodegaForm.ciudadId,
                    municipiosSubnodo: municipiosPayload,
                    estado: bodegaForm.estado,
                });
                setBodegas((prev) => [...prev.filter((b) => getBodegaId(b) !== editingBodegaId), updated].sort((a, b) => a.nombre.localeCompare(b.nombre)));
                cancelarEdicionBodega();
                toast.success('Bodega actualizada.');
            }
            else {
                const created = await inventarioService.crearBodega({
                    nombre: bodegaForm.nombre,
                    descripcion: bodegaForm.descripcion,
                    departamentoId: bodegaForm.depId,
                    ciudadId: bodegaForm.ciudadId,
                    municipiosSubnodo: municipiosPayload,
                });
                setBodegas((prev) => [...prev, created].sort((a, b) => a.nombre.localeCompare(b.nombre)));
                setBodegaForm(bodegaFormVacio());
                toast.success('Bodega creada.');
            }
        }
        catch (error) {
            console.error('Error guardando bodega:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la bodega.');
        }
        finally {
            setSaving(false);
        }
    };
    /**
     * Bodegas: DELETE /api/inventario/bodegas/{id}, retira la fila de la lista local; estado `bodegaDeleteBusy`.
     */
    const confirmarEliminarBodega = async (): Promise<void> => {
        if (!bodegaDeleteTarget)
            return;
        const id = getBodegaId(bodegaDeleteTarget);
        if (!id) {
            toast.error('La bodega no tiene un ID válido para eliminar. Actualiza la lista e intenta nuevamente.');
            return;
        }
        try {
            setBodegaDeleteBusy(true);
            await inventarioService.eliminarBodega(id);
            setBodegas((prev) => prev.filter((b) => getBodegaId(b) !== id));
            if (editingBodegaId === id)
                cancelarEdicionBodega();
            setBodegaDeleteTarget(null);
            toast.success('Bodega eliminada.');
        }
        catch (error) {
            console.error('Error eliminando bodega:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar la bodega.');
        }
        finally {
            setBodegaDeleteBusy(false);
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
    const registrarMovimiento = async (): Promise<void> => {
        let preparado: ReturnType<typeof prepararMovimientoInventario>;
        try {
            preparado = prepararMovimientoInventario(movimientoForm, tiposMovimientoEntradaActivos, ordenesCompra);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el movimiento.', error instanceof ErrorMovimientoInventario ? error.opciones : undefined);
            return;
        }
        const { cantidad, costoUnitario, tipoSeleccionado, esTraslado, esEntradaCompraPorTipo, motivoRegistro } = preparado;
        const claveMovimiento = movimientoForm.recepcionCompraId
            || movimientoForm.ordenCompraId
            || `${movimientoForm.sku.trim().toUpperCase()}::${movimientoForm.bodega.trim()}`;
        if (registrandoMovimientoIds.has(claveMovimiento)) {
            toast.info('Este movimiento ya se está registrando.');
            return;
        }
        // Se registra en segundo plano: reiniciamos el formulario YA (no esperamos la respuesta)
        // para que el usuario pueda seleccionar y registrar otro comprobante/movimiento de
        // inmediato, en vez de quedar bloqueado hasta que este termine (mismo patrón que
        // confirmar orden de compra / comprobante de entrada).
        setMovimientoForm((prev) => ({
            ...movimientoInicial,
            tipo: tipoSeleccionado.naturaleza,
            tipoMovimientoConfigId: prev.tipoMovimientoConfigId,
            bodega: prev.bodega,
        }));
        setRegistrandoMovimientoIds((prev) => new Set(prev).add(claveMovimiento));
        const toastId = toast.loading('Registrando movimiento en kardex...');
        try {
            if (esEntradaCompraPorTipo && movimientoForm.recepcionCompraId) {
                // Subproceso manual: el comprobante (recepción) ya existe en borrador; aquí se confirma para aplicar kardex+contable.
                const data = await movimientoDominio.registrarKardexRecepcionOrdenCompraDesdeFormulario(movimientoForm);
                setComprobanteEntradaData(data);
                setComprobanteEntradaDoc({
                    tipo: movimientoForm.documentoTipo.trim(),
                    numero: movimientoForm.documentoNumero.trim(),
                });
                setComprobanteEntradaOpen(true);
                setReporteKardexRecepcionId(movimientoForm.recepcionCompraId);
                setReporteKardexOpen(true);
                const [stock, kardexActualizado, comprobantesActualizados] = await Promise.all([
                    inventarioService.stockActual(),
                    inventarioService.listarKardex({ limit: 100 }),
                    inventarioService.listarComprobantesEntradaMovimientos(),
                ]);
                setStockActual(stock);
                setKardex(kardexActualizado);
                setComprobantesEntradaMov(comprobantesActualizados);
                const contable = data?.comprobanteContable;
                toast.update(toastId, {
                    render: contable?.numero
                        ? `Comprobante confirmado. Contable ${contable.tipo || 'COMPROBANTE_ENTRADA'} · ${contable.numero}. Kardex e inventario actualizados.`
                        : (data?.msg || 'Comprobante confirmado. Kardex y contabilidad actualizados.'),
                    type: 'success',
                    isLoading: false,
                    autoClose: 9000,
                });
                return;
            }
            if (tipoSeleccionado.naturaleza === 'ENTRADA' && movimientoForm.ordenCompraId) {
                const data = await movimientoDominio.registrarRecepcionOrdenCompraDesdeFormulario(movimientoForm, cantidad);
                setComprobanteEntradaData(data);
                setComprobanteEntradaDoc({
                    tipo: movimientoForm.documentoTipo.trim(),
                    numero: movimientoForm.documentoNumero.trim(),
                });
                setComprobanteEntradaOpen(true);
                setOrdenesCompra((prev) => prev.map((oc) => (getOrdenCompraId(oc) === getOrdenCompraId(data.orden) ? data.orden : oc)));
                const [stock, kardexActualizado] = await Promise.all([
                    inventarioService.stockActual(),
                    inventarioService.listarKardex({ limit: 100 }),
                ]);
                setStockActual(stock);
                setKardex(kardexActualizado);
                toast.update(toastId, {
                    render: FLUJO_COMPRAS_PASOS.comprobanteOk(data.orden?.numeroOrden || 'OC', String(data.orden?.estado || 'actualizada'), true),
                    type: 'success',
                    isLoading: false,
                    autoClose: 9000,
                });
                return;
            }
            if (esTraslado) {
                const traslado = await movimientoDominio.registrarTrasladoDesdeFormulario(movimientoForm, cantidad, motivoRegistro);
                setKardex((prev) => [traslado.entrada, traslado.salida, ...prev].slice(0, 100));
                toast.update(toastId, {
                    render: 'Traslado registrado: salida en origen y entrada en destino (kardex + contable).',
                    type: 'success',
                    isLoading: false,
                    autoClose: 6000,
                });
            }
            else {
                const movimiento = await movimientoDominio.registrarMovimientoSimple(movimientoForm, cantidad, costoUnitario, motivoRegistro, tipoSeleccionado);
                setKardex((prev) => [movimiento, ...prev].slice(0, 100));
                toast.update(toastId, {
                    render: 'Movimiento registrado en kardex y comprobante contable.',
                    type: 'success',
                    isLoading: false,
                    autoClose: 6000,
                });
            }
            const [stock, comprobantesActualizados] = await Promise.all([
                inventarioService.stockActual(),
                inventarioService.listarComprobantesEntradaMovimientos(),
            ]);
            setStockActual(stock);
            setComprobantesEntradaMov(comprobantesActualizados);
        }
        catch (error) {
            console.error('Error registrando movimiento:', error);
            toast.update(toastId, {
                render: mensajeErrorComprasInventario(error, 'No se pudo registrar el movimiento.'),
                type: 'error',
                isLoading: false,
                autoClose: 10000,
            });
        }
        finally {
            setRegistrandoMovimientoIds((prev) => {
                const next = new Set(prev);
                next.delete(claveMovimiento);
                return next;
            });
        }
    };
    const solicitarAjuste = async (): Promise<void> => {
        let preparado: ReturnType<typeof inventarioCatalogos.prepararSolicitudAjuste>;
        try {
            preparado = inventarioCatalogos.prepararSolicitudAjuste(ajusteForm);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const { data: created, msg } = await inventarioService.solicitarAjuste(preparado);
            setAjustes((prev) => [created, ...prev]);
            void refreshAjustes();
            setAjusteForm(ajusteInicial);
            toast.success(msg || 'Solicitud enviada. Queda en espera de aprobación.');
        }
        catch (error) {
            console.error('Error solicitando ajuste:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo solicitar el ajuste.');
        }
        finally {
            setSaving(false);
        }
    };
    const cambiarEstadoAjuste = async (ajuste: AjusteInventario, accion: 'aprobar' | 'rechazar'): Promise<void> => {
        const ajusteId = getAjusteInventarioId(ajuste);
        if (!ajusteId) {
            toast.error('No se pudo identificar el ajuste. Recargue la lista e intente de nuevo.');
            return;
        }
        try {
            setSaving(true);
            const resultado = accion === 'aprobar'
                ? await inventarioService.aprobarAjuste(ajusteId)
                : await inventarioService.rechazarAjuste(ajusteId, 'Rechazado desde panel de inventario');
            setAjustes((prev) => prev.map((item) => (getAjusteInventarioId(item) === ajusteId ? resultado.data : item)));
            void refreshAjustes();
            const [stock, comprobantesActualizados] = await Promise.all([
                inventarioService.stockActual(),
                inventarioService.listarComprobantesEntradaMovimientos(),
            ]);
            setStockActual(stock);
            setComprobantesEntradaMov(comprobantesActualizados);
            toast.success(resultado.msg
                || (accion === 'aprobar' ? 'Ajuste aprobado y movimiento registrado en kardex.' : 'Ajuste rechazado correctamente.'));
        }
        catch (error) {
            console.error('Error cambiando ajuste:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el ajuste.');
        }
        finally {
            setSaving(false);
        }
    };
    const crearSku = async (): Promise<void> => {
        let preparado: ReturnType<typeof prepararSkuInventario>;
        try {
            preparado = prepararSkuInventario(skuForm, skuEditandoId, productosSku, codigosBarrasExistentes);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el SKU.');
            return;
        }
        const { sku, payloadBase } = preparado;
        try {
            setSaving(true);
            if (skuEditandoId) {
                const updated = await productosService.actualizarProductoAdmin(skuEditandoId, payloadBase);
                const updatedId = getProductoId(updated);
                setProductosSku((prev) => [...prev.filter((producto) => getProductoId(producto) !== updatedId), updated]);
                setSkuEditandoId(null);
                setSkuForm(skuFormInicial);
                setSkuModalOpen(false);
                if (activeTab === 'stock' && (stockFiltro.sku.trim() || bodegaVistaStock.trim())) {
                    await aplicarFiltroStock();
                }
                else {
                    await refrescarStockResumen();
                }
                toast.success('SKU actualizado.');
                return;
            }
            const created = await productosService.crearProductoAdmin({
                sku,
                ...payloadBase,
            });
            const createdId = getProductoId(created);
            setProductosSku((prev) => [...prev.filter((producto) => getProductoId(producto) !== createdId), created]);
            setMovimientoForm((prev) => ({ ...prev, sku: created.sku || sku }));
            setSkuForm(skuFormInicial);
            setSkuModalOpen(false);
            toast.success('SKU creado y seleccionado.');
        }
        catch (error) {
            console.error(skuEditandoId ? 'Error actualizando SKU:' : 'Error creando SKU:', error);
            toast.error(error instanceof Error
                ? error.message.replace(/^\[\d+\]\s*/, '')
                : skuEditandoId ? 'No se pudo actualizar el SKU.' : 'No se pudo crear el SKU.');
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
    const abrirModalTiposMovimiento = (): void => {
        setTipoMovimientoDraft(tipoMovimientoDraftInicial);
        setTipoModalOpen(true);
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
    const abrirModalSkuCatalogo = (): void => {
        setSkuCatalogoOpen(true);
        productosService.listarCodigosBarrasRegistrados()
            .then(setCodigosRegistrados)
            .catch(() => { });
    };
    const handleCodigoEscaneado = useCallback((codigo: string): void => {
        if (skuCatalogoOpen) {
            setFiltroEscaner(codigo);
            return;
        }
        setCodigoEscaneadoDetalle(codigo);
    }, [skuCatalogoOpen]);
    useBarcodeScanner(handleCodigoEscaneado);
    const abrirModalCrearSku = (): void => {
        setSkuEditandoId(null);
        setSkuForm(skuFormInicial);
        setSkuModalOpen(true);
    };
    const editarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite editar SKU.');
            return;
        }
        try {
            setSaving(true);
            const sku = String(producto.sku || '').trim().toUpperCase();
            const stockRows = await inventarioService.stockActual({ sku });
            const stockKardex = resolverStockKardexSku(sku, stockRows);
            setSkuEditandoId(productoId);
            setSkuForm({
                sku,
                codigoBarras: String(producto.codigoBarras || ''),
                nombre: String(producto.nombre || ''),
                precio: producto.precio != null ? String(producto.precio) : '',
                tipo: String(producto.tipo || 'FISICO'),
                unidadMedida: String(producto.unidadMedida || 'UNIDAD'),
                stockMinimo: String(Number(producto.stockMinimo || 0)),
                stockKardex: String(stockKardex),
                descripcion: String(producto.descripcion || producto.descripcionCorta || ''),
            });
            setSkuCatalogoOpen(false);
            setSkuModalOpen(true);
        }
        catch (error) {
            console.error('Error cargando stock kardex para edicion:', error);
            toast.error('No se pudo cargar el stock kardex del SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const cerrarModalSku = (open: boolean): void => {
        setSkuModalOpen(open);
        if (!open) {
            setSkuEditandoId(null);
            setSkuForm(skuFormInicial);
        }
    };
    const seleccionarSkuCatalogo = (producto: BackendProducto): void => {
        const sku = String(producto.sku || '').trim().toUpperCase();
        if (!sku)
            return;
        setMovimientoForm((prev) => ({ ...prev, sku }));
        setSkuCatalogoOpen(false);
        toast.success(`SKU ${sku} seleccionado.`);
    };
    const desactivarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite desactivar SKU.');
            return;
        }
        if (!window.confirm(`Deseas desactivar el SKU ${producto.sku || producto.nombre}?`))
            return;
        try {
            setSaving(true);
            await productosService.desactivarProductoAdmin(productoId);
            setProductosSku((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            setSkusInactivos((prev) => [...prev.filter((item) => getProductoId(item) !== productoId), { ...producto, estadoProducto: false, estadoCatalogo: 'INACTIVO' }]);
            toast.success('SKU desactivado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo desactivar el SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const reactivarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite reactivar SKU.');
            return;
        }
        try {
            setSaving(true);
            // Sin `soloRelacionVenta`: el backend sincroniza estadoCatalogo y estadoProducto del producto de inventario.
            await productosService.actualizarProductoAdmin(productoId, { estadoCatalogo: 'ACTIVO' });
            setSkusInactivos((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            setProductosSku((prev) => [...prev.filter((item) => getProductoId(item) !== productoId), { ...producto, estadoProducto: true, estadoCatalogo: 'ACTIVO' }]);
            toast.success('SKU reactivado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo reactivar el SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const eliminarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite eliminar SKU.');
            return;
        }
        try {
            setSaving(true);
            await productosService.eliminarProductoAdmin(productoId);
            setProductosSku((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            toast.success('SKU eliminado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo eliminar el SKU.');
            throw error;
        }
        finally {
            setSaving(false);
        }
    };
    const onProveedorActualizado = (proveedor: InventarioProveedor): void => {
        const id = String(proveedor._id || proveedor.iud || '');
        setProveedoresCompra((prev) => prev
            .map((item) => String(item._id || item.iud || '') === id ? proveedor : item)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
    };
    const onProveedorEliminado = (id: string): void => {
        setProveedoresCompra((prev) => prev.filter((item) => String(item._id || item.iud || '') !== id));
    };
    const eliminarSkusCatalogoMasivo = async (productos: BackendProducto[]): Promise<void> => {
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite eliminar SKU.');
            return;
        }
        toast.info(`Eliminación masiva iniciada para ${productos.length} SKU(s). Se validarán las transacciones antes de eliminar.`);
        setSaving(true);
        try {
            const resultados = new Array<PromiseSettledResult<string>>(productos.length);
            let siguienteIndice = 0;
            const eliminarSiguiente = async (): Promise<void> => {
                while (siguienteIndice < productos.length) {
                    const indice = siguienteIndice;
                    siguienteIndice += 1;
                    const producto = productos[indice];
                    const productoId = getProductoId(producto);
                    try {
                        if (!productoId)
                            throw new Error(`Sin ID: ${producto.sku}`);
                        await productosService.eliminarProductoAdmin(productoId);
                        resultados[indice] = { status: 'fulfilled', value: productoId };
                    }
                    catch (reason) {
                        resultados[indice] = { status: 'rejected', reason };
                    }
                }
            };
            const concurrencia = Math.min(8, productos.length);
            await Promise.all(Array.from({ length: concurrencia }, () => eliminarSiguiente()));
            const exitosos = resultados
                .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
                .map((r) => r.value);
            const fallidos = resultados.flatMap((resultado, index) => (resultado.status === 'rejected'
                ? [{
                        sku: productos[index]?.sku || productos[index]?.nombre || 'SKU desconocido',
                        motivo: resultado.reason?.message || 'No se pudo eliminar.',
                    }]
                : []));
            if (exitosos.length > 0) {
                const eliminadosSet = new Set(exitosos);
                setProductosSku((prev) => prev.filter((item) => !eliminadosSet.has(getProductoId(item))));
            }
            if (fallidos.length === 0) {
                toast.success(`${exitosos.length} SKU(s) eliminados.`);
            }
            else {
                const detalle = fallidos
                    .slice(0, 3)
                    .map(({ sku, motivo }) => `${sku}: ${motivo}`)
                    .join(' | ');
                const adicionales = fallidos.length > 3 ? ` | y ${fallidos.length - 3} más` : '';
                toast.warning(`${exitosos.length} eliminados, ${fallidos.length} no permitidos. ${detalle}${adicionales}`);
            }
        }
        finally {
            setSaving(false);
        }
    };
    const eliminarCodigoBarrasCatalogo = async (productos: BackendProducto[]): Promise<void> => {
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite eliminar codigos de barras.');
            return;
        }
        const resultados = await Promise.allSettled(productos.map(async (producto) => {
            const productoId = getProductoId(producto);
            if (!productoId)
                throw new Error(`Sin ID: ${producto.sku}`);
            await productosService.eliminarCodigoBarrasAdmin(productoId);
            return productoId;
        }));
        const exitosos = resultados
            .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
            .map((r) => r.value);
        const nFallidos = resultados.filter((r) => r.status === 'rejected').length;
        if (exitosos.length > 0) {
            const eliminadosSet = new Set(exitosos);
            setProductosSku((prev) => prev.map((item) => eliminadosSet.has(getProductoId(item)) ? { ...item, codigoBarras: undefined } : item));
            setCodigosRegistrados((prev) => {
                const next = new Set(prev);
                eliminadosSet.forEach((id) => next.delete(id));
                return next;
            });
        }
        if (nFallidos === 0)
            toast.success(`${exitosos.length} codigo(s) de barras eliminados.`);
        else
            toast.warning(`${exitosos.length} eliminados, ${nFallidos} fallaron.`);
    };
    const codigosBarrasEnUso = (): Set<string> => new Set(skuOptions
        .map((p) => normalizarCodigoBarrasAlfanumerico(String(p.codigoBarras || '')))
        .filter(Boolean));
    const generarCodigoSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite generar codigo de barras.');
            return;
        }
        try {
            setSaving(true);
            const codigoBarras = generarCodigoBarrasDesdeSkú(producto.sku || '', codigosBarrasEnUso());
            const actualizado = await productosService.actualizarProductoAdmin(productoId, { codigoBarras });
            setProductosSku((prev) => prev.map((item) => (getProductoId(item) === productoId ? { ...item, ...actualizado } : item)));
            setCodigosRegistrados((prev) => new Set([...prev, productoId]));
            toast.success('Codigo de barras generado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo generar el codigo de barras.');
        }
        finally {
            setSaving(false);
        }
    };
    const generarCodigosMasivoSkuCatalogo = async (asignaciones: Array<{
        producto: BackendProducto;
        codigoBarras: string;
    }>): Promise<void> => {
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite generar codigos de barras.');
            return;
        }
        if (asignaciones.length === 0) {
            toast.info('No hay códigos para generar.');
            return;
        }
        // Tareas ya vienen pre-calculadas desde el modal de preview
        const tareas = asignaciones
            .map(({ producto, codigoBarras }) => {
            const productoId = getProductoId(producto);
            if (!productoId)
                return null;
            return { productoId, codigoBarras };
        })
            .filter((t): t is {
            productoId: string;
            codigoBarras: string;
        } => t !== null);
        if (tareas.length === 0)
            return;
        // 2. Toast de progreso en 2do plano — sin setSaving(true) para no bloquear la página
        let completados = 0;
        const toastId = toast.info(`Generando 0 / ${tareas.length} codigos de barras...`, { autoClose: false });
        // 3. Lotes de 15 para no saturar el pool de conexiones de MongoDB
        const LOTE = 15;
        const resultados: PromiseSettledResult<{
            productoId: string;
            actualizado: BackendProducto;
        }>[] = [];
        for (let i = 0; i < tareas.length; i += LOTE) {
            const lote = tareas.slice(i, i + LOTE);
            const loteResultados = await Promise.allSettled(lote.map(({ productoId, codigoBarras }) => productosService.actualizarProductoAdmin(productoId, { codigoBarras })
                .then((actualizado) => {
                completados += 1;
                toast.update(toastId, {
                    render: `Generando ${completados} / ${tareas.length} codigos de barras...`,
                });
                return { productoId, actualizado };
            })));
            resultados.push(...loteResultados);
        }
        // 4. Actualizar lista en un solo setState
        const exitosos = resultados
            .filter((r): r is PromiseFulfilledResult<{
            productoId: string;
            actualizado: BackendProducto;
        }> => r.status === 'fulfilled')
            .map((r) => r.value);
        if (exitosos.length > 0) {
            const mapa = new Map(exitosos.map(({ productoId, actualizado }) => [productoId, actualizado]));
            setProductosSku((prev) => prev.map((item) => {
                const id = getProductoId(item);
                return mapa.has(id) ? { ...item, ...mapa.get(id)! } : item;
            }));
            setCodigosRegistrados((prev) => new Set([...prev, ...exitosos.map((e) => e.productoId)]));
        }
        const fallidos = tareas.length - exitosos.length;
        toast.dismiss(toastId);
        if (fallidos === 0) {
            toast.success(`${exitosos.length} codigo(s) de barras generados.`);
        }
        else {
            toast.warning(`${exitosos.length} generados, ${fallidos} fallaron.`);
        }
    };
    const exportarCatalogoExcel = async ({ tipo, productos, }: {
        tipo?: string;
        productos: BackendProducto[];
    }): Promise<void> => {
        const productoIds = productos.map((producto) => getProductoId(producto)).filter(Boolean);
        try {
            await productosService.exportarProductosExcel({ tipo, productoIds });
            toast.success(productoIds.length > 0
                ? `${productoIds.length} producto(s) seleccionado(s) exportado(s).`
                : 'Plantilla de importacion exportada correctamente.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo exportar el catalogo.');
        }
    };
    const importarCatalogoExcel = async (file: File): Promise<{
        total: number;
        insertados: number;
        errores: {
            fila: number;
            error: string;
        }[];
    }> => {
        const esJson = /\.json$/i.test(file.name) || file.type === 'application/json';
        const formatoLabel = esJson ? 'JSON' : 'Excel';
        const toastId = toast.info(`Importando archivo ${formatoLabel} (${file.name})...`, { autoClose: false });
        try {
            const result = await productosService.importarProductosExcel(file);
            if (result.insertados > 0) {
                const [nuevos, registrados] = await Promise.all([
                    productosService.listarProductosAdmin({ resumenInventario: true }),
                    productosService.listarCodigosBarrasRegistrados(),
                ]);
                repartirSkus(nuevos);
                setCodigosRegistrados(registrados);
            }
            toast.dismiss(toastId);
            if (result.errores.length > 0) {
                toast.warning(`${result.insertados} de ${result.total} productos importados desde ${formatoLabel}. ${result.errores.length} fila(s) con errores.`);
            }
            else if (result.insertados > 0) {
                toast.success(`${result.insertados} producto(s) importados correctamente desde ${formatoLabel}.`);
            }
            else {
                toast.warning('Ningún producto fue importado. Revisa el archivo.');
            }
            if (result.secuencia && result.secuencia.incrementados > 0) {
                const { codigo, contadorAnterior, contadorNuevo } = result.secuencia;
                toast.info(`Contador ${codigo}: ${contadorAnterior} → ${contadorNuevo} productos.`);
            }
            return result;
        }
        catch (error: any) {
            toast.dismiss(toastId);
            const mensaje = error?.message || 'No se pudo importar el archivo.';
            toast.error(mensaje);
            throw error instanceof Error ? error : new Error(mensaje);
        }
    };
    const editarTipoMovimiento = (tipo: InventarioTipoMovimiento): void => {
        setTipoMovimientoDraft({
            _id: idTipoMovimiento(tipo) || undefined,
            codigo: tipo.codigo,
            nombre: tipo.nombre,
            descripcion: tipo.descripcion || '',
            naturaleza: tipo.naturaleza,
            estado: tipo.estado,
        });
    };
    const guardarTipoMovimiento = async (): Promise<void> => {
        if (!tipoMovimientoDraft.codigo.trim() || !tipoMovimientoDraft.nombre.trim()) {
            toast.error('Codigo y nombre son obligatorios.');
            return;
        }
        try {
            setSaving(true);
            const saved = tipoMovimientoDraft._id
                ? await inventarioService.actualizarTipoMovimiento(tipoMovimientoDraft._id, tipoMovimientoDraft)
                : await inventarioService.crearTipoMovimiento(tipoMovimientoDraft);
            setTiposMovimiento((prev) => {
                const savedId = idTipoMovimiento(saved);
                const exists = prev.some((tipo) => idTipoMovimiento(tipo) === savedId);
                const next = exists
                    ? prev.map((tipo) => (idTipoMovimiento(tipo) === savedId ? saved : tipo))
                    : [...prev, saved];
                return next.sort((a, b) => a.naturaleza.localeCompare(b.naturaleza) || a.nombre.localeCompare(b.nombre));
            });
            setMovimientoForm((prev) => ({
                ...prev,
                tipo: 'ENTRADA',
                tipoMovimientoConfigId: saved.naturaleza === 'ENTRADA' && saved.estado
                    ? idTipoMovimiento(saved)
                    : prev.tipoMovimientoConfigId,
            }));
            setTipoMovimientoDraft(tipoMovimientoDraftInicial);
            toast.success(tipoMovimientoDraft._id ? 'Tipo actualizado.' : 'Tipo creado.');
        }
        catch (error) {
            console.error('Error guardando tipo de movimiento:', error);
            toast.error('No se pudo guardar el tipo de movimiento.');
        }
        finally {
            setSaving(false);
        }
    };
    const abrirModalTipoProducto = (): void => {
        setTipoProductoEditandoId(null);
        setTipoProductoDraft({ nombre: '', codigo: '' });
        setTipoProductoModalOpen(true);
        void productosService.listarTiposProducto()
            .then((tiposActivos) => setTiposProducto(tiposActivos))
            .catch((error) => {
            console.error('Error actualizando tipos de producto:', error);
            toast.error('No se pudieron actualizar los tipos de producto.');
        });
    };
    const crearTipoProductoInventario = async (): Promise<void> => {
        if (!tipoProductoDraft.nombre.trim() || tipoProductoDraft.afectaInventario === undefined)
            return;
        try {
            setSaving(true);
            const payload = {
                afectaInventario: tipoProductoDraft.afectaInventario,
                nombre: tipoProductoDraft.nombre.trim(),
                codigo: tipoProductoDraft.codigo.trim() || undefined,
            } as TipoProductoPayload;
            const saved = tipoProductoEditandoId
                ? await productosService.actualizarTipoProducto(tipoProductoEditandoId, payload)
                : await productosService.crearTipoProducto(payload);
            setTiposProducto((prev) => [
                ...prev.filter((tipo) => String(tipo.iud || tipo._id || tipo.id || '') !== tipoProductoEditandoId),
                saved,
            ].sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''))));
            setSkuForm((prev) => ({ ...prev, tipo: saved.codigo ?? prev.tipo }));
            toast.success(tipoProductoEditandoId ? 'Tipo modificado correctamente.' : 'Tipo creado correctamente.');
            setTipoProductoEditandoId(null);
            setTipoProductoDraft({ nombre: '', codigo: '' });
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tipo de producto.');
        }
        finally {
            setSaving(false);
        }
    };
    const editarTipoProductoInventario = (tipo: BackendTipoProducto): void => {
        const id = String(tipo.iud || tipo._id || tipo.id || '');
        if (!id)
            return;
        setTipoProductoEditandoId(id);
        setTipoProductoDraft({ nombre: tipo.nombre || '', codigo: tipo.codigo || '', afectaInventario: tipo.afectaInventario });
    };
    const cancelarEdicionTipoProducto = (): void => {
        setTipoProductoEditandoId(null);
        setTipoProductoDraft({ nombre: '', codigo: '' });
    };
    const eliminarTipoProductoInventario = async (tipo: BackendTipoProducto): Promise<void> => {
        const id = String(tipo.iud || tipo._id || tipo.id || '');
        if (!id)
            return;
        if (!window.confirm('¿Desactivar el tipo de producto "' + tipo.nombre + '"?'))
            return;
        try {
            setSaving(true);
            await productosService.eliminarTipoProducto(id);
            setTiposProducto((prev) => prev.filter((item) => String(item.iud || item._id || item.id || '') !== id));
            setSkuForm((prev) => prev.tipo === tipo.codigo ? { ...prev, tipo: '' } : prev);
            if (tipoProductoEditandoId === id)
                cancelarEdicionTipoProducto();
            toast.success('Tipo de producto desactivado correctamente.');
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo desactivar el tipo de producto.');
        }
        finally {
            setSaving(false);
        }
    };
    const abrirModalUnidadMedida = (): void => {
        setUnidadMedidaDraft(unidadMedidaDraftInicial);
        setUnidadModalOpen(true);
    };
    const editarUnidadMedida = (unidad: InventarioUnidadMedida): void => {
        const rel = unidad.unidadBaseRelacionada;
        const relId = rel && typeof rel === 'object' && '_id' in rel && rel._id
            ? String(rel._id)
            : '';
        setUnidadMedidaDraft({
            _id: unidad._id,
            codigo: unidad.codigo,
            nombre: unidad.nombre,
            tipoUnidad: unidad.tipoUnidad || 'UNIDAD',
            descripcion: unidad.descripcion || '',
            estado: unidad.estado,
            esUnidadBaseInventario: unidad.esUnidadBaseInventario !== false,
            unidadBaseRelacionadaId: relId,
            factorConversionHaciaBase: unidad.factorConversionHaciaBase != null && Number.isFinite(Number(unidad.factorConversionHaciaBase))
                ? String(unidad.factorConversionHaciaBase)
                : '',
        });
    };
    const guardarUnidadMedida = async (): Promise<void> => {
        let payload: ReturnType<typeof inventarioCatalogos.prepararUnidadMedida>;
        try {
            payload = inventarioCatalogos.prepararUnidadMedida(unidadMedidaDraft);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const saved = unidadMedidaDraft._id
                ? await inventarioService.actualizarUnidadMedida(unidadMedidaDraft._id, payload)
                : await inventarioService.crearUnidadMedida(payload as Omit<InventarioUnidadMedida, '_id'>);
            setUnidadesMedida((prev) => {
                const exists = prev.some((unidad) => unidad._id === saved._id);
                const next = exists ? prev.map((unidad) => (unidad._id === saved._id ? saved : unidad)) : [...prev, saved];
                return next.sort((a, b) => a.nombre.localeCompare(b.nombre));
            });
            if (saved.estado) {
                setSkuForm((prev) => ({ ...prev, unidadMedida: saved.codigo }));
            }
            setUnidadMedidaDraft(unidadMedidaDraftInicial);
            toast.success(unidadMedidaDraft._id ? 'Unidad actualizada.' : 'Unidad creada.');
        }
        catch (error) {
            console.error('Error guardando unidad de medida:', error);
            toast.error('No se pudo guardar la unidad de medida.');
        }
        finally {
            setSaving(false);
        }
    };
    const crearTipoUnidadMedida = async (payload: {
        codigo?: string;
        nombre: string;
        descripcion?: string;
    }): Promise<InventarioTipoUnidadMedida> => {
        const saved = await inventarioService.crearTipoUnidadMedida(payload);
        setTiposUnidadMedida((prev) => {
            const exists = prev.some((tipo) => tipo._id === saved._id || tipo.codigo === saved.codigo);
            const next = exists ? prev.map((tipo) => (tipo._id === saved._id || tipo.codigo === saved.codigo ? saved : tipo)) : [...prev, saved];
            return next.sort((a, b) => a.nombre.localeCompare(b.nombre));
        });
        setUnidadMedidaDraft((prev) => ({ ...prev, tipoUnidad: saved.codigo }));
        return saved;
    };
    const inactivarUnidadMedida = async (unidad: InventarioUnidadMedida): Promise<void> => {
        if (!unidad.estado)
            return;
        try {
            setSaving(true);
            const updated = await inventarioService.actualizarUnidadMedida(unidad._id, { estado: false });
            setUnidadesMedida((prev) => {
                const next = prev
                    .map((u) => (u._id === updated._id ? { ...u, ...updated } : u))
                    .sort((a, b) => a.nombre.localeCompare(b.nombre));
                setSkuForm((p) => {
                    if (p.unidadMedida !== unidad.codigo)
                        return p;
                    const first = next.find((x) => x.estado);
                    return { ...p, unidadMedida: first?.codigo ?? 'UNIDAD' };
                });
                return next;
            });
            setUnidadMedidaDraft((d) => (d._id === unidad._id ? { ...d, estado: false } : d));
            toast.success('Unidad inactivada.');
        }
        catch (error) {
            console.error('Error inactivando unidad de medida:', error);
            const msg = error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo inactivar la unidad.';
            toast.error(msg);
            throw error;
        }
        finally {
            setSaving(false);
        }
    };
    const confirmarEliminarUnidadMedida = async (): Promise<void> => {
        if (!unidadDeleteTarget)
            return;
        try {
            setUnidadDeleteBusy(true);
            await inventarioService.eliminarUnidadMedida(unidadDeleteTarget._id);
            setUnidadesMedida((prev) => {
                const next = prev.filter((u) => u._id !== unidadDeleteTarget._id);
                setSkuForm((p) => {
                    if (p.unidadMedida !== unidadDeleteTarget.codigo)
                        return p;
                    const first = next.find((x) => x.estado);
                    return { ...p, unidadMedida: first?.codigo ?? 'UNIDAD' };
                });
                return next;
            });
            setUnidadMedidaDraft((d) => (d._id === unidadDeleteTarget._id ? unidadMedidaDraftInicial : d));
            setUnidadDeleteTarget(null);
            toast.success('Unidad eliminada.');
        }
        catch (error) {
            console.error('Error eliminando unidad de medida:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar la unidad.');
        }
        finally {
            setUnidadDeleteBusy(false);
        }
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
    const eliminarTipoMovimiento = async (tipo: InventarioTipoMovimiento): Promise<void> => {
        const id = idTipoMovimiento(tipo);
        if (!id)
            return;
        if (!window.confirm(`Confirma eliminar el tipo de movimiento "${tipo.nombre}".`))
            return;
        try {
            setSaving(true);
            await inventarioService.eliminarTipoMovimiento(id);
            setTiposMovimiento((prev) => prev.filter((tipo) => idTipoMovimiento(tipo) !== id));
            setTipoMovimientoDraft(tipoMovimientoDraftInicial);
            toast.success('Tipo de movimiento eliminado.');
        }
        catch (error) {
            console.error('Error eliminando tipo de movimiento:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar el tipo de movimiento.');
        }
        finally {
            setSaving(false);
        }
    };
    const handleStockSkuChange = useCallback((sku: string): void => {
        setStockFiltro((prev) => (prev.sku === sku ? prev : { ...prev, sku }));
    }, []);
    const claveMovimientoActual = movimientoForm.recepcionCompraId
        || movimientoForm.ordenCompraId
        || `${String(movimientoForm.sku || '').trim().toUpperCase()}::${String(movimientoForm.bodega || '').trim()}`;
    const registrandoMovimientoActual = registrandoMovimientoIds.has(claveMovimientoActual);
    const refrescarCatalogoSku = async (): Promise<void> => {
        const [nuevos, registrados] = await Promise.all([
            productosService.listarProductosAdmin({ resumenInventario: true }),
            productosService.listarCodigosBarrasRegistrados(),
        ]);
        repartirSkus(nuevos);
        setCodigosRegistrados(registrados);
        toast.success('Lista de SKUs actualizada.');
    };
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
