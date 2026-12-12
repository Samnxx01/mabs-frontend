/** @module Estado, efectos y coordinacion visual del inventario. Las reglas y calculos viven en services/inventario. */
import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { useInventarioTarjetasDinamicas } from "@/app/hooks/inventario/useInventarioTarjetasDinamicas";
import { useAjustesPantalla } from "@/app/hooks/inventario/pantalla/useAjustesPantalla";
import { useArchivosCatalogoSkuPantalla } from "@/app/hooks/inventario/pantalla/useArchivosCatalogoSkuPantalla";
import { useBodegasPantalla } from "@/app/hooks/inventario/pantalla/useBodegasPantalla";
import { useCargaInventarioPantalla } from "@/app/hooks/inventario/pantalla/useCargaInventarioPantalla";
import { useCatalogoSkuPantalla } from "@/app/hooks/inventario/pantalla/useCatalogoSkuPantalla";
import { useCodigosBarrasSkuPantalla } from "@/app/hooks/inventario/pantalla/useCodigosBarrasSkuPantalla";
import { useComprasPantalla } from "@/app/hooks/inventario/pantalla/useComprasPantalla";
import { useComprobantesEntradaPantalla } from "@/app/hooks/inventario/pantalla/useComprobantesEntradaPantalla";
import { useConfigKardexPantalla } from "@/app/hooks/inventario/pantalla/useConfigKardexPantalla";
import { useActivacionSkuPantalla } from "@/app/hooks/inventario/pantalla/useActivacionSkuPantalla";
import { useFormularioSkuPantalla } from "@/app/hooks/inventario/pantalla/useFormularioSkuPantalla";
import { useMovimientoFormularioPantalla } from "@/app/hooks/inventario/pantalla/useMovimientoFormularioPantalla";
import { useRegistroMovimientoPantalla } from "@/app/hooks/inventario/pantalla/useRegistroMovimientoPantalla";
import { useSeleccionLineaMovimiento } from "@/app/hooks/inventario/pantalla/useSeleccionLineaMovimiento";
import { useStockKardexPantalla } from "@/app/hooks/inventario/pantalla/useStockKardexPantalla";
import { useTiposMovimientoPantalla } from "@/app/hooks/inventario/pantalla/useTiposMovimientoPantalla";
import { useTiposProductoPantalla } from "@/app/hooks/inventario/pantalla/useTiposProductoPantalla";
import { useUnidadesMedidaPantalla } from "@/app/hooks/inventario/pantalla/useUnidadesMedidaPantalla";
import { useAuth } from "@/app/providers/AuthProvider";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import * as inventarioCalculos from "@/app/services/inventario/inventarioCalculosService";
import type { InventarioOrdenCompra } from "@/app/services/inventarioService";
import { useEffect, useMemo, useState } from "react";
/** Campos donde puede venir la razón social del usuario para el encabezado de impresión. */
type DatosEmpresaUsuario = {
    corporativo?: { razon_social?: string };
    tenantCorporativo?: { razon_social?: string };
    perfil?: { corporativo?: { razon_social?: string }; razon_social?: string };
    empresa?: string;
    nombreEmpresa?: string;
};
export type InventarioPageProps = {
    /** Rutas dinámicas que deben abrir una pestaña concreta al montar (p. ej. wrapper `InventarioOrdenComprasTab.tsx`). */
    initialActiveTab?: InventarioTabValue;
};
/**
 * Contrato de la pantalla Inventario. Compone los hooks de `hooks/inventario/pantalla`, uno por responsabilidad
 * (existencias, movimientos, compras, ajustes, bodegas, configuracion, SKU, tipos y unidades, cargas).
 * Aqui quedan la pestaña activa, `loading`/`saving`, los permisos del usuario y los datos derivados de varios.
 */
export function useInventario(props: InventarioPageProps = {}) {
    const { initialActiveTab } = props;
    const { user } = useAuth();
    const realtimeConnected = useRealtimeConnectionStatus();
    const { menuTabs: inventarioMenuTabs, loading: loadingInventarioTabs } = useInventarioTarjetasDinamicas(user);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<InventarioTabValue>(() => {
        const t = initialActiveTab ?? 'stock';
        if (t === 'config')
            return 'stock';
        return t;
    });
    const tenantScope = user?.auth?.tenantScope || {};
    const nombreCorporativoImpresion = useMemo(() => {
        const currentUser = user as DatosEmpresaUsuario | null;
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
    const existencias = useStockKardexPantalla();
    const movimiento = useMovimientoFormularioPantalla();
    const { movimientoForm, setMovimientoForm, motivosMovimiento } = movimiento;
    const comprobantes = useComprobantesEntradaPantalla();
    const { setStockActual, setKardex } = existencias;
    const { comprobantesEntradaMov, setComprobantesEntradaMov } = comprobantes;
    const compras = useComprasPantalla({ setSaving, setMovimientoForm, setStockActual, setKardex, setComprobantesEntradaMov });
    const ajustes = useAjustesPantalla({ setSaving, setStockActual, setComprobantesEntradaMov });
    const bodegas = useBodegasPantalla(setSaving);
    const configuracion = useConfigKardexPantalla(setSaving);
    const catalogo = useCatalogoSkuPantalla();
    const tipos = useTiposMovimientoPantalla(setSaving, setMovimientoForm);
    const unidades = useUnidadesMedidaPantalla(setSaving, catalogo.setSkuForm);
    const tiposProducto = useTiposProductoPantalla(setSaving, catalogo.setSkuForm);
    const resumen = useMemo(() => ({ ...inventarioCalculos.resumenInventario(existencias.stockActual, ajustes.ajustes), pendientes: ajustes.pendientes }), [ajustes.ajustes, existencias.stockActual, ajustes.pendientes]);
    const sumSubtotalOrdenCompra = (oc: InventarioOrdenCompra) => inventarioCalculos.sumSubtotalOrdenCompra(oc);
    const seleccionLinea = useSeleccionLineaMovimiento({
        setMovimientoForm, motivosMovimiento, comprobantesEntradaMov, ordenesCompra: compras.ordenesCompra,
        tiposMovimientoEntradaActivos: tipos.tiposMovimientoEntradaActivos,
    });
    const { loadData } = useCargaInventarioPantalla({
        activeTab, loading, setLoading, existencias, movimiento, comprobantes, compras, ajustes, bodegas, configuracion,
        catalogo, tiposMovimiento: tipos, unidades, tiposProducto,
    });
    // La pestaña elegida debe estar entre las que el menu permite.
    // Si la pestaña activa deja de estar permitida se pasa a la primera durante el render (converge: la nueva sí está en la lista).
    if (inventarioMenuTabs.length && !inventarioMenuTabs.some((t) => t.value === activeTab)) {
        setActiveTab(inventarioMenuTabs[0].value);
    }
    // Catálogo de departamentos y ciudades de bodegas: va después de la carga inicial y de la validación de pestañas, como al inicio.
    const { cargarGeografia } = bodegas;
    useEffect(() => {
        void cargarGeografia();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- Carga única al montar; cargarGeografia se recrea en cada render y repetiría la petición.
    }, []);
    const registro = useRegistroMovimientoPantalla({
        movimientoForm, setMovimientoForm, tiposMovimientoEntradaActivos: tipos.tiposMovimientoEntradaActivos,
        compras, comprobantes, stock: existencias,
    });
    const formularioSku = useFormularioSkuPantalla({ catalogo, existencias, activeTab, puedeGestionarSku, setSaving, setMovimientoForm });
    const estadoSku = useActivacionSkuPantalla(catalogo, puedeGestionarSku, setSaving);
    const codigosBarras = useCodigosBarrasSkuPantalla(catalogo, puedeGestionarSku, setSaving);
    const archivosSku = useArchivosCatalogoSkuPantalla(catalogo);
    return {
        refrescarCatalogoSku: catalogo.refrescarCatalogoSku,
        user,
        realtimeConnected,
        inventarioMenuTabs,
        loadingInventarioTabs,
        loading,
        saving,
        config: configuracion.config,
        bodegas: bodegas.bodegas,
        stockActual: existencias.stockActual,
        productosSku: catalogo.productosSku,
        skusInactivos: catalogo.skusInactivos,
        repartirSkus: catalogo.repartirSkus,
        tiposMovimiento: tipos.tiposMovimiento,
        tiposProducto: tiposProducto.tiposProducto,
        tipoProductoModalOpen: tiposProducto.tipoProductoModalOpen,
        setTipoProductoModalOpen: tiposProducto.setTipoProductoModalOpen,
        tipoProductoDraft: tiposProducto.tipoProductoDraft,
        setTipoProductoDraft: tiposProducto.setTipoProductoDraft,
        tipoProductoEditandoId: tiposProducto.tipoProductoEditandoId,
        unidadesMedida: unidades.unidadesMedida,
        kardex: existencias.kardex,
        paginacionKardex: existencias.paginacionKardex,
        ajustes: ajustes.ajustes,
        stockConsulta: existencias.stockConsulta,
        stockFiltro: existencias.stockFiltro,
        bodegaVistaStock: existencias.bodegaVistaStock,
        bodegaForm: bodegas.bodegaForm,
        setBodegaForm: bodegas.setBodegaForm,
        editingBodegaId: bodegas.editingBodegaId,
        bodegaDeleteTarget: bodegas.bodegaDeleteTarget,
        setBodegaDeleteTarget: bodegas.setBodegaDeleteTarget,
        bodegaDeleteBusy: bodegas.bodegaDeleteBusy,
        bodegaDepartamentos: bodegas.bodegaDepartamentos,
        bodegaCiudades: bodegas.bodegaCiudades,
        movimientoForm,
        setMovimientoForm,
        ajusteForm: ajustes.ajusteForm,
        setAjusteForm: ajustes.setAjusteForm,
        ajusteFiltro: ajustes.ajusteFiltro,
        setAjusteFiltro: ajustes.setAjusteFiltro,
        activeTab,
        setActiveTab,
        skuModalOpen: catalogo.skuModalOpen,
        skuCatalogoOpen: catalogo.skuCatalogoOpen,
        setSkuCatalogoOpen: catalogo.setSkuCatalogoOpen,
        filtroEscaner: catalogo.filtroEscaner,
        setFiltroEscaner: catalogo.setFiltroEscaner,
        codigoEscaneadoDetalle: catalogo.codigoEscaneadoDetalle,
        setCodigoEscaneadoDetalle: catalogo.setCodigoEscaneadoDetalle,
        codigosRegistrados: catalogo.codigosRegistrados,
        setCodigosRegistrados: catalogo.setCodigosRegistrados,
        skuEditandoId: catalogo.skuEditandoId,
        skuForm: catalogo.skuForm,
        setSkuForm: catalogo.setSkuForm,
        tipoModalOpen: tipos.tipoModalOpen,
        setTipoModalOpen: tipos.setTipoModalOpen,
        kardexControlModalOpen: configuracion.kardexControlModalOpen,
        setKardexControlModalOpen: configuracion.setKardexControlModalOpen,
        kardexControlAyudaOpen: configuracion.kardexControlAyudaOpen,
        setKardexControlAyudaOpen: configuracion.setKardexControlAyudaOpen,
        kardexOmitirControlDuplicadoDraft: configuracion.kardexOmitirControlDuplicadoDraft,
        setKardexOmitirControlDuplicadoDraft: configuracion.setKardexOmitirControlDuplicadoDraft,
        tipoMovimientoDraft: tipos.tipoMovimientoDraft,
        setTipoMovimientoDraft: tipos.setTipoMovimientoDraft,
        unidadModalOpen: unidades.unidadModalOpen,
        setUnidadModalOpen: unidades.setUnidadModalOpen,
        unidadMedidaDraft: unidades.unidadMedidaDraft,
        setUnidadMedidaDraft: unidades.setUnidadMedidaDraft,
        unidadDeleteTarget: unidades.unidadDeleteTarget,
        setUnidadDeleteTarget: unidades.setUnidadDeleteTarget,
        unidadDeleteBusy: unidades.unidadDeleteBusy,
        tiposUnidadMedida: unidades.tiposUnidadMedida,
        proveedoresCompra: compras.proveedoresCompra,
        proveedorModalOpen: compras.proveedorModalOpen,
        setProveedorModalOpen: compras.setProveedorModalOpen,
        ordenCompraModalOpen: compras.ordenCompraModalOpen,
        ordenEditando: compras.ordenEditando,
        ordenesCompra: compras.ordenesCompra,
        motivosMovimiento,
        comprobantesEntradaMov,
        comprobanteVistaOpen: comprobantes.comprobanteVistaOpen,
        setComprobanteVistaOpen: comprobantes.setComprobanteVistaOpen,
        comprobanteVistaId: comprobantes.comprobanteVistaId,
        setComprobanteVistaId: comprobantes.setComprobanteVistaId,
        reporteKardexOpen: comprobantes.reporteKardexOpen,
        setReporteKardexOpen: comprobantes.setReporteKardexOpen,
        reporteKardexRecepcionId: comprobantes.reporteKardexRecepcionId,
        setReporteKardexRecepcionId: comprobantes.setReporteKardexRecepcionId,
        causalMotivoModalOpen: movimiento.causalMotivoModalOpen,
        setCausalMotivoModalOpen: movimiento.setCausalMotivoModalOpen,
        estadosMovimientoModalOpen: movimiento.estadosMovimientoModalOpen,
        setEstadosMovimientoModalOpen: movimiento.setEstadosMovimientoModalOpen,
        comprobanteEntradaOpen: comprobantes.comprobanteEntradaOpen,
        setComprobanteEntradaOpen: comprobantes.setComprobanteEntradaOpen,
        comprobanteEntradaData: comprobantes.comprobanteEntradaData,
        setComprobanteEntradaData: comprobantes.setComprobanteEntradaData,
        comprobanteEntradaDoc: comprobantes.comprobanteEntradaDoc,
        setComprobanteEntradaDoc: comprobantes.setComprobanteEntradaDoc,
        confirmandoComprobanteIds: comprobantes.confirmandoComprobanteIds,
        handleOrdenCompraModalChange: compras.handleOrdenCompraModalChange,
        abrirNuevaOrdenCompra: compras.abrirNuevaOrdenCompra,
        abrirEditarOrdenCompra: compras.abrirEditarOrdenCompra,
        resumen,
        bodegaOptions: bodegas.bodegaOptions,
        skuOptions: catalogo.skuOptions,
        codigosBarrasExistentes: catalogo.codigosBarrasExistentes,
        nombreCorporativoImpresion,
        puedeGestionarSku,
        esUsuarioTenantSuperAdmin,
        tiposMovimientoActivos: tipos.tiposMovimientoActivos,
        tiposMovimientoEntradaActivos: tipos.tiposMovimientoEntradaActivos,
        sumSubtotalOrdenCompra,
        recargarComprobantesEntrada: comprobantes.recargarComprobantesEntrada,
        confirmarComprobanteMovimiento: comprobantes.confirmarComprobanteMovimiento,
        ...seleccionLinea,
        loadData,
        refreshOrdenesCompra: compras.refreshOrdenesCompra,
        sincronizarTrasCambioComprobante: compras.sincronizarTrasCambioComprobante,
        refreshStockYKardex: existencias.refreshStockYKardex,
        onOrdenEliminada: compras.onOrdenEliminada,
        onOrdenCreada: compras.onOrdenCreada,
        onOrdenActualizadaEnPadre: compras.onOrdenActualizadaEnPadre,
        refreshAjustes: ajustes.refreshAjustes,
        paginacionAjustes: ajustes.paginacionAjustes,
        consultarStock: existencias.consultarStock,
        handleBodegaVistaStockChange: existencias.handleBodegaVistaStockChange,
        guardarMonedaInventario: configuracion.guardarMonedaInventario,
        iniciarEdicionBodega: bodegas.iniciarEdicionBodega,
        cancelarEdicionBodega: bodegas.cancelarEdicionBodega,
        guardarBodegaForm: bodegas.guardarBodegaForm,
        confirmarEliminarBodega: bodegas.confirmarEliminarBodega,
        guardarProveedorCompra: compras.guardarProveedorCompra,
        ...registro,
        solicitarAjuste: ajustes.solicitarAjuste,
        cambiarEstadoAjuste: ajustes.cambiarEstadoAjuste,
        ...formularioSku,
        recargarMotivosMovimiento: movimiento.recargarMotivosMovimiento,
        abrirModalTiposMovimiento: tipos.abrirModalTiposMovimiento,
        abrirModalCausalesMotivo: movimiento.abrirModalCausalesMotivo,
        abrirModalKardexControlDuplicado: configuracion.abrirModalKardexControlDuplicado,
        abrirAyudaKardexControlDuplicado: configuracion.abrirAyudaKardexControlDuplicado,
        guardarConfigKardexControlDuplicado: configuracion.guardarConfigKardexControlDuplicado,
        ...estadoSku,
        onProveedorActualizado: compras.onProveedorActualizado,
        onProveedorEliminado: compras.onProveedorEliminado,
        ...codigosBarras,
        ...archivosSku,
        editarTipoMovimiento: tipos.editarTipoMovimiento,
        guardarTipoMovimiento: tipos.guardarTipoMovimiento,
        abrirModalTipoProducto: tiposProducto.abrirModalTipoProducto,
        crearTipoProductoInventario: tiposProducto.crearTipoProductoInventario,
        editarTipoProductoInventario: tiposProducto.editarTipoProductoInventario,
        cancelarEdicionTipoProducto: tiposProducto.cancelarEdicionTipoProducto,
        eliminarTipoProductoInventario: tiposProducto.eliminarTipoProductoInventario,
        abrirModalUnidadMedida: unidades.abrirModalUnidadMedida,
        editarUnidadMedida: unidades.editarUnidadMedida,
        guardarUnidadMedida: unidades.guardarUnidadMedida,
        crearTipoUnidadMedida: unidades.crearTipoUnidadMedida,
        inactivarUnidadMedida: unidades.inactivarUnidadMedida,
        confirmarEliminarUnidadMedida: unidades.confirmarEliminarUnidadMedida,
        getTipoMovimientoLabel: tipos.getTipoMovimientoLabel,
        eliminarTipoMovimiento: tipos.eliminarTipoMovimiento,
        handleStockSkuChange: existencias.handleStockSkuChange,
    };
}
