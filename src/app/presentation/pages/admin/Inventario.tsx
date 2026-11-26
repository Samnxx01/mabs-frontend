/** @module Vista de inventario: renderiza datos del hook y controles de seleccion. */
import Precarga from '@/app/presentation/components/common/Precarga';
import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { getProductoId } from "@/app/services/inventario/inventarioBarcodeService";
import { tipoMovimientoDraftInicial,unidadMedidaDraftInicial } from "@/app/services/inventario/inventarioFormulariosService";
import { type InventarioMovimiento } from "@/app/services/inventarioService";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select";
import { RefreshCcw } from "lucide-react";
import React, { lazy, Suspense } from "react";
import { toast } from "react-toastify";
// Pestañas distintas de la inicial (stock): su código se descarga al abrirlas.
const InventarioAjustesTab = lazy(() => import("@/app/presentation/pages/admin/components/InventarioAjustesTab"));
const InventarioBodegasTab = lazy(() => import("@/app/presentation/pages/admin/components/InventarioBodegasTab"));
const InventarioConciliacionTab = lazy(() => import("@/app/presentation/pages/admin/components/InventarioConciliacionTab"));
const InventarioMovimientosTab = lazy(() => import("@/app/presentation/pages/admin/components/InventarioMovimientosTab"));
const InventarioOrdenComprasTab = lazy(() => import("@/app/presentation/pages/admin/components/InventarioOrdenComprasTab"));
const InventarioTrmConfiguracionTab = lazy(() => import("@/app/presentation/pages/admin/components/InventarioTrmConfiguracionTab"));
const BODEGA_TODAS = '__TODAS__';
export type InventarioPageProps = {
  /** Rutas dinámicas que deben abrir una pestaña concreta al montar (p. ej. wrapper `InventarioOrdenComprasTab.tsx`). */
  initialActiveTab?: InventarioTabValue;
};
/** @module Vista de Inventario. Renderiza el contrato del hook y conecta eventos visuales. */
import { useInventario } from "@/app/hooks/useInventario";
import ModuleHelpButton from "@/app/presentation/components/common/ModuleHelpButton";
import InventarioCausalAjusteModal from "@/app/presentation/pages/admin/components/InventarioCausalAjusteModal";
import InventarioComprobanteEntradaModal from "@/app/presentation/pages/admin/components/InventarioComprobanteEntradaModal";
import InventarioComprobanteEntradaVistaModal from "@/app/presentation/pages/admin/components/InventarioComprobanteEntradaVistaModal";
import InventarioEstadoOrdenCompraConfigModal from "@/app/presentation/pages/admin/components/InventarioEstadoOrdenCompraConfigModal";
import InventarioKardexControlDuplicadoModal,{ InventarioKardexControlDuplicadoAyudaDialog } from "@/app/presentation/pages/admin/components/InventarioKardexControlDuplicadoModal";
import InventarioMenuTabs from "@/app/presentation/pages/admin/components/InventarioMenuTabs";
import InventarioReporteKardexModal from "@/app/presentation/pages/admin/components/InventarioReporteKardexModal";
import InventarioSkuCatalogoModal from "@/app/presentation/pages/admin/components/InventarioSkuCatalogoModal";
import InventarioSkuModal from "@/app/presentation/pages/admin/components/InventarioSkuModal";
import InventarioSkuStockSelect from "@/app/presentation/pages/admin/components/InventarioSkuStockSelect";
import InventarioStockTab from "@/app/presentation/pages/admin/components/InventarioStockTab";
import InventarioTipoMovimientoModal from "@/app/presentation/pages/admin/components/InventarioTipoMovimientoModal";
import InventarioTipoProductoModal from "@/app/presentation/pages/admin/components/InventarioTipoProductoModal";
import InventarioUnidadMedidaModal from "@/app/presentation/pages/admin/components/InventarioUnidadMedidaModal";
import ProductoDetalleEscaneoModal from "@/app/presentation/pages/admin/components/ProductoDetalleEscaneoModal";
import { reconectarSocket } from "@/app/socket/socketService";
import { Alert,AlertDescription,AlertTitle } from "@/components/ui/alert";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import { Tabs,TabsContent } from "@/components/ui/tabs";
import { AlertTriangle,Radio } from "lucide-react";
const MONEY = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});
const DEPARTAMENTO_NOMBRES: Record<string, string> = {
  '1': 'Amazonas', '2': 'Antioquia', '3': 'Arauca', '4': 'Atlántico', '5': 'Bogotá D.C.',
  '6': 'Bolívar', '7': 'Boyacá', '8': 'Caldas', '9': 'Caquetá', '10': 'Casanare',
  '11': 'Cauca', '12': 'Cesar', '13': 'Chocó', '14': 'Córdoba', '15': 'Cundinamarca',
  '16': 'Guainía', '17': 'Guaviare', '18': 'Huila', '19': 'La Guajira', '20': 'Magdalena',
  '21': 'Meta', '22': 'Nariño', '23': 'Norte de Santander', '24': 'Putumayo', '25': 'Quindío',
  '26': 'Risaralda', '27': 'San Andrés y Providencia', '28': 'Santander', '29': 'Sucre',
  '30': 'Tolima', '31': 'Valle del Cauca', '32': 'Vaupés', '33': 'Vichada',
};
const formatDate = (value?: string | Date | null | { $date?: string }): string => {
  if (!value) return 'Sin fecha';
  if (typeof value === 'object' && !(value instanceof Date)) {
    const nested = (value as { $date?: string }).$date;
    if (nested) return formatDate(nested);
    return 'Sin fecha';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Sin fecha';
  return date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};
const fechaMovimientoKardex = (mov: InventarioMovimiento): string | Date | undefined =>
  mov.createdAt || mov.auditoria?.timestamp || mov.auditoriaRelacion?.confirmadoEn || mov.updatedAt;
const estadoBadge = (estado: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
  if (estado === 'APROBADO' || estado === 'REINGRESADA') return 'default';
  if (estado === 'RECHAZADO' || estado === 'DADA_DE_BAJA') return 'destructive';
  if (estado === 'SOLICITADO' || estado === 'EN_CUARENTENA') return 'secondary';
  return 'outline';
};

/**
 * Capas y carga:
 * - Cómo se carga: la ruta dinámica abre Inventario o una página Inventario*Page que lo monta con initialActiveTab.
 * - Pestañas: stock va en el mismo chunk; movimientos, órdenes de compra, ajustes, conciliación, bodegas y TRM se
 *   cargan con React.lazy al activarse (Suspense con Precarga de sección).
 * - Componente → hook (hooks/useInventario) → services (inventarioService, productosService) → cliente HTTP único.
 * - Orden de peticiones: al montar, useInventario#loadData pide en paralelo configuración, bodegas, stock, ajustes,
 *   productos, tipos de movimiento, unidades, tipos de unidad, causales y tipos de producto (cada una con 15 s de
 *   espera y valor vacío si falla). En paralelo y por separado se pide el catálogo de departamentos y ciudades.
 *   Al activar la pestaña órdenes de compra se piden proveedores y órdenes; al activar movimientos, proveedores,
 *   órdenes y comprobantes de entrada (se repiten en cada activación). Los dos efectos esperan a que termine loadData.
 * - Recarga: acciones del usuario, filtros y eventos de socket de inventario (ver el hook). Caché propia: NO EXISTE.
 */
export default function Inventario(props: InventarioPageProps = {}) {
const {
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
    paginacionAjustes,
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
} = useInventario(props);
const renderBodegaSelect = (value: string, onChange: (value: string) => void): React.ReactElement => (
    <Select
      value={value || BODEGA_TODAS}
      onValueChange={(next) => onChange(next === BODEGA_TODAS ? '' : next)}
    >
      <SelectTrigger>
        <SelectValue placeholder="Selecciona bodega" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={BODEGA_TODAS}>Todas las bodegas</SelectItem>
        {bodegaOptions.map((nombre) => (
          <SelectItem key={nombre} value={nombre}>{nombre}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
const renderBodegaVistaStockSelect = (): React.ReactElement => (
    <Select
      value={bodegaVistaStock || BODEGA_TODAS}
      onValueChange={(next) => {
        const bodega = next === BODEGA_TODAS ? '' : next;
        handleBodegaVistaStockChange(bodega);
      }}
    >
      <SelectTrigger className="border-input bg-background">
        <SelectValue placeholder={bodegaOptions.length ? 'Selecciona bodega' : 'Sin bodegas activas'} />
      </SelectTrigger>
      <SelectContent className="max-h-72 border-border bg-popover">
        <SelectItem value={BODEGA_TODAS}>Todas las bodegas</SelectItem>
        {bodegaOptions.map((nombre) => (
          <SelectItem key={nombre} value={nombre}>{nombre}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
const renderSkuSelect = (value: string, onChange: (value: string) => void): React.ReactElement => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger title={skuOptions.find((producto) => producto.sku === value)?.nombre || 'Selecciona un SKU'}>
        <SelectValue placeholder="Selecciona SKU" />
      </SelectTrigger>
      <SelectContent>
        {skuOptions.map((producto) => (
          <SelectItem
            key={getProductoId(producto) || producto.sku}
            value={producto.sku || ''}
            title={`Producto: ${producto.nombre || 'Sin nombre'}`}
            aria-label={`${producto.sku}. ${producto.nombre || 'Sin nombre'}`}
            className="group items-start"
          >
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{producto.sku}</span>
              <span className="hidden whitespace-normal pt-0.5 text-xs text-muted-foreground group-hover:block group-focus:block group-data-[highlighted]:block">
                Producto: {producto.nombre || 'Sin nombre'}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
if (loading) {
    return <Precarga mensaje="Cargando inventario" />;
  }
return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-primary">ERP Inventario</p>
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <h1 className="text-2xl font-bold tracking-normal text-foreground md:text-3xl">Inventario y kardex</h1>
            <ModuleHelpButton id="btn-ayuda-modulo-inventario" title="Ayuda de Inventario y kardex" description="Consulta existencias, registra movimientos, administra bodegas y controla compras sin modificar el historial del kardex." details={["Stock muestra saldos por SKU y bodega.", "Movimientos registra entradas y salidas auditables.", "Orden/compras administra órdenes y comprobantes.", "Ajustes y bodegas corrigen o distribuyen existencias."]} />
          </div>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Gestiona stock, movimientos inmutables, bodegas, cierres contables y ajustes con documento soporte.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
          <Button
            type="button"
            variant="outline"
            className={realtimeConnected
              ? 'shrink-0 border-emerald-500/60 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
              : 'shrink-0 border-amber-500/60 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'}
            onClick={() => {
              if (!realtimeConnected) reconectarSocket();
              toast.info(realtimeConnected ? 'Visualización en tiempo real activa.' : 'Conexión en tiempo real inactiva. Intentando reconectar...');
            }}
            title={realtimeConnected ? 'Datos sincronizados en tiempo real' : 'Reconectar visualización en tiempo real'}
          >
            <Radio className={`mr-2 h-4 w-4 ${realtimeConnected ? 'animate-pulse' : ''}`} />
            Visualización en tiempo real
          </Button>
          <div className="min-w-[200px] space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Vista por bodega</p>
            {renderBodegaVistaStockSelect()}
          </div>
          <Button variant="outline" onClick={() => void loadData()} disabled={saving} className="shrink-0">
            <RefreshCcw className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>SKUs con saldo</CardDescription>
            <CardTitle className="text-2xl">{resumen.skus}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unidades disponibles</CardDescription>
            <CardTitle className="text-2xl">{resumen.unidades.toLocaleString('es-CO')}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Valor inventario sin IVA</CardDescription>
            <CardTitle className="text-2xl">{MONEY.format(resumen.valorSinIva)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Valor inventario con IVA</CardDescription>
            <CardTitle className="text-2xl">{MONEY.format(resumen.valorConIva)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Ajustes pendientes</CardDescription>
            <CardTitle className="text-2xl">{resumen.pendientes}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Alert variant="info">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Kardex inmutable</AlertTitle>
        <AlertDescription>
          Los movimientos no se editan ni se eliminan. Las correcciones deben registrarse con reversas o ajustes aprobados.
        </AlertDescription>
      </Alert>

      {!loadingInventarioTabs && inventarioMenuTabs.length === 0 ? (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Sin pestañas parametrizadas</AlertTitle>
          <AlertDescription>
            Autoriza o parametriza formularios de inventario para construir este menú dinámicamente.
          </AlertDescription>
        </Alert>
      ) : null}

      {inventarioMenuTabs.length > 0 ? (
        <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as InventarioTabValue)}
        className="space-y-4"
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <InventarioMenuTabs activeTab={activeTab} onTabChange={setActiveTab} user={user} tabs={inventarioMenuTabs} />
          </div>
          <ModuleHelpButton id={`btn-ayuda-submodulo-inventario-${activeTab}`} compact title={`Ayuda: ${inventarioMenuTabs.find((tab) => tab.value === activeTab)?.label || activeTab}`} description="Ayuda del submódulo seleccionado. Las operaciones respetan la bodega visible, permisos y trazabilidad del documento soporte." />
        </div>

        <TabsContent value="stock" className="space-y-4">
          <InventarioStockTab
            stockFiltro={stockFiltro}
            stockConsulta={stockConsulta}
            stockActual={stockActual}
            kardex={kardex}
            paginacionKardex={paginacionKardex}
            money={MONEY}
            skuSelect={(
              <InventarioSkuStockSelect
                skuOptions={skuOptions}
                value={stockFiltro.sku}
                onChange={handleStockSkuChange}
              />
            )}
            consultarStock={consultarStock}
            formatDate={formatDate}
            fechaMovimiento={fechaMovimientoKardex}
            getTipoMovimientoLabel={getTipoMovimientoLabel}
            etiquetaVista={bodegaVistaStock.trim() || 'Todas las bodegas'}
          />
        </TabsContent>

        <TabsContent value="movimientos">
          <Suspense fallback={<Precarga variante="seccion" />}>
            <InventarioMovimientosTab
              movimientoForm={movimientoForm}
              setMovimientoForm={setMovimientoForm}
              ordenesCompra={ordenesCompra}
              comprobantesEntrada={comprobantesEntradaMov}
              stockActual={stockActual}
              onOrdenCompraLineChange={seleccionarLineaOrdenCompraMovimiento}
              onComprobanteSalidaLineChange={seleccionarLineaComprobanteSalida}
              onComprobanteEntradaLineChange={seleccionarLineaComprobanteEntradaCompra}
              onVerComprobante={(recepcionId) => {
                setComprobanteVistaId(recepcionId);
                setComprobanteVistaOpen(true);
              }}
              onVerReporteKardex={(recepcionId) => {
                setReporteKardexRecepcionId(recepcionId);
                setReporteKardexOpen(true);
              }}
              onRecargarComprobantes={recargarComprobantesEntrada}
              tiposMovimientoActivos={tiposMovimientoEntradaActivos}
              motivos={motivosMovimiento}
              saving={registrandoMovimientoActual}
              renderSkuSelect={renderSkuSelect}
              renderBodegaSelect={renderBodegaSelect}
              abrirModalTiposMovimiento={abrirModalTiposMovimiento}
              abrirModalCausalesMotivo={abrirModalCausalesMotivo}
              abrirModalEstadosMovimiento={() => setEstadosMovimientoModalOpen(true)}
              abrirModalKardexControlDuplicado={abrirModalKardexControlDuplicado}
              abrirAyudaKardexControlDuplicado={abrirAyudaKardexControlDuplicado}
              kardexOmitirControlDuplicado={config?.kardex?.omitirControlDuplicado === true}
              abrirModalSkuCatalogo={abrirModalSkuCatalogo}
              abrirModalSku={abrirModalCrearSku}
              registrarMovimiento={registrarMovimiento}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="orden-compras" className="space-y-4">
          <Suspense fallback={<Precarga variante="seccion" />}>
            <InventarioOrdenComprasTab
              proveedorModalOpen={proveedorModalOpen}
              ordenCompraModalOpen={ordenCompraModalOpen}
              saving={saving}
              proveedoresCompra={proveedoresCompra}
              ordenesCompra={ordenesCompra}
              bodegas={bodegas}
              productosSku={productosSku}
              money={MONEY}
              ordenEdicion={ordenEditando}
              setProveedorModalOpen={setProveedorModalOpen}
              onOrdenCompraModalChange={handleOrdenCompraModalChange}
              abrirNuevaOrdenCompra={abrirNuevaOrdenCompra}
              abrirEditarOrdenCompra={abrirEditarOrdenCompra}
              guardarProveedorCompra={guardarProveedorCompra}
              onProveedorActualizado={onProveedorActualizado}
              onProveedorEliminado={onProveedorEliminado}
              refreshOrdenesCompra={refreshOrdenesCompra}
              onOrdenCreada={onOrdenCreada}
              onOrdenEliminada={onOrdenEliminada}
              onOrdenActualizadaEnPadre={onOrdenActualizadaEnPadre}
              refreshStockYKardex={refreshStockYKardex}
              sumSubtotalOrdenCompra={sumSubtotalOrdenCompra}
              esTenantSuperAdmin={esUsuarioTenantSuperAdmin}
              config={config}
              nombreCorporativo={nombreCorporativoImpresion}
              onIrAParametrizacionReglas={() => setActiveTab('trm')}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="ajustes" className="space-y-4">
          <Suspense fallback={<Precarga variante="seccion" />}>
            <InventarioAjustesTab
              ajusteForm={ajusteForm}
              setAjusteForm={setAjusteForm}
              ajusteFiltro={ajusteFiltro}
              setAjusteFiltro={setAjusteFiltro}
              ajustes={ajustes}
              bodegas={bodegas}
              saving={saving}
              solicitarAjuste={solicitarAjuste}
              refreshAjustes={refreshAjustes}
              cambiarEstadoAjuste={cambiarEstadoAjuste}
              paginacion={paginacionAjustes}
              estadoBadge={estadoBadge}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="conciliacion" className="space-y-4">
          <Suspense fallback={<Precarga variante="seccion" />}>
            <InventarioConciliacionTab />
          </Suspense>
        </TabsContent>

        <TabsContent value="bodegas" className="space-y-4">
          <Suspense fallback={<Precarga variante="seccion" />}>
            <InventarioBodegasTab
              bodegaForm={bodegaForm}
              setBodegaForm={setBodegaForm}
              editingBodegaId={editingBodegaId}
              saving={saving}
              bodegas={bodegas}
              bodegaDepartamentos={bodegaDepartamentos}
              bodegaCiudades={bodegaCiudades}
              departamentoNombres={DEPARTAMENTO_NOMBRES}
              bodegaDeleteTarget={bodegaDeleteTarget}
              bodegaDeleteBusy={bodegaDeleteBusy}
              setBodegaDeleteTarget={setBodegaDeleteTarget}
              cancelarEdicionBodega={cancelarEdicionBodega}
              guardarBodegaForm={guardarBodegaForm}
              iniciarEdicionBodega={iniciarEdicionBodega}
              confirmarEliminarBodega={confirmarEliminarBodega}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="trm" className="space-y-4">
          <Suspense fallback={<Precarga variante="seccion" />}>
            <InventarioTrmConfiguracionTab
              config={config}
              saving={saving}
              onGuardarMonedaInventario={guardarMonedaInventario}
            />
          </Suspense>
        </TabsContent>
      </Tabs>
      ) : null}

      <InventarioCausalAjusteModal
        open={causalMotivoModalOpen}
        onOpenChange={setCausalMotivoModalOpen}
        saving={saving}
        title="Catálogo de motivos (causales)"
        description="Parametrice los motivos que aparecen en el select al registrar movimientos en kardex. Solo las causales activas se listan en el formulario."
        onCausalesActualizadas={() => {
          void recargarMotivosMovimiento().then(() => {
            toast.success('Catálogo de motivos actualizado.');
          });
        }}
      />

      <InventarioEstadoOrdenCompraConfigModal
        open={estadosMovimientoModalOpen}
        onOpenChange={setEstadosMovimientoModalOpen}
        dominio="INVENTORY_LEDGER"
        title="Parametrización de estados — Movimientos de inventario"
        description="Administre el flujo del kardex: estado inicial, confirmación, destino y comportamiento contable. Los estados desactivados se conservan para la trazabilidad histórica."
      />

      <InventarioTipoMovimientoModal
        open={tipoModalOpen}
        saving={saving}
        tipos={tiposMovimiento}
        draft={tipoMovimientoDraft}
        onOpenChange={setTipoModalOpen}
        onDraftChange={setTipoMovimientoDraft}
        onSubmit={() => void guardarTipoMovimiento()}
        onEdit={editarTipoMovimiento}
        onDelete={(tipo) => void eliminarTipoMovimiento(tipo)}
        onReset={() => setTipoMovimientoDraft(tipoMovimientoDraftInicial)}
      />

      <InventarioKardexControlDuplicadoModal
        open={kardexControlModalOpen}
        saving={saving}
        omitirControlDuplicado={kardexOmitirControlDuplicadoDraft}
        auditoria={config?.kardex?.auditoria}
        historial={config?.kardex?.historial}
        onOpenChange={setKardexControlModalOpen}
        onOmitirChange={setKardexOmitirControlDuplicadoDraft}
        onSubmit={() => void guardarConfigKardexControlDuplicado()}
      />

      <InventarioKardexControlDuplicadoAyudaDialog
        open={kardexControlAyudaOpen}
        onOpenChange={setKardexControlAyudaOpen}
      />

      <InventarioSkuModal
        open={skuModalOpen}
        saving={saving}
        mode={skuEditandoId ? 'edit' : 'create'}
        productoId={skuEditandoId}
        form={skuForm}
        unidadesMedida={unidadesMedida}
        tiposProducto={tiposProducto}
        codigosBarrasExistentes={codigosBarrasExistentes}
        excluirCodigoBarras={skuForm.codigoBarras}
        onOpenChange={cerrarModalSku}
        onFormChange={setSkuForm}
        onOpenUnidadMedida={abrirModalUnidadMedida}
        onOpenTipoProducto={abrirModalTipoProducto}
        onSubmit={() => void crearSku()}
      />

      <InventarioTipoProductoModal
        open={tipoProductoModalOpen}
        saving={saving}
        tipos={tiposProducto}
        draft={tipoProductoDraft}
        editingId={tipoProductoEditandoId}
        onOpenChange={(open) => {
          setTipoProductoModalOpen(open);
          if (!open) cancelarEdicionTipoProducto();
        }}
        onDraftChange={setTipoProductoDraft}
        onEdit={editarTipoProductoInventario}
        onDelete={(tipo) => { void eliminarTipoProductoInventario(tipo); }}
        onCancelEdit={cancelarEdicionTipoProducto}
        onSubmit={() => void crearTipoProductoInventario()}
      />

      <InventarioSkuCatalogoModal
        open={skuCatalogoOpen}
        saving={saving}
        productos={skuOptions}
        productosInactivos={skusInactivos}
        codigosRegistrados={codigosRegistrados}
        puedeGestionarSku={puedeGestionarSku}
        initialFiltro={filtroEscaner}
        onOpenChange={(open) => { setSkuCatalogoOpen(open); if (!open) setFiltroEscaner(''); }}
        onSelectSku={seleccionarSkuCatalogo}
        onEditSku={puedeGestionarSku ? editarSkuCatalogo : undefined}
        onDesactivarSku={desactivarSkuCatalogo}
        onReactivarSku={puedeGestionarSku ? reactivarSkuCatalogo : undefined}
        onEliminarSku={eliminarSkuCatalogo}
        onEliminarSkusMasivo={puedeGestionarSku ? eliminarSkusCatalogoMasivo : undefined}
        onEliminarCodigoBarras={puedeGestionarSku ? eliminarCodigoBarrasCatalogo : undefined}
        onGenerarCodigoBarras={generarCodigoSkuCatalogo}
        onGenerarCodigosMasivo={puedeGestionarSku ? generarCodigosMasivoSkuCatalogo : undefined}
        onRefresh={refrescarCatalogoSku}
        onExportarExcel={exportarCatalogoExcel}
        onImportarExcel={puedeGestionarSku ? importarCatalogoExcel : undefined}
      />

      <ProductoDetalleEscaneoModal
        codigoBarras={codigoEscaneadoDetalle}
        onClose={() => setCodigoEscaneadoDetalle(null)}
      />

      <InventarioUnidadMedidaModal
        open={unidadModalOpen}
        saving={saving}
        unidades={unidadesMedida}
        tiposUnidad={tiposUnidadMedida}
        draft={unidadMedidaDraft}
        onOpenChange={setUnidadModalOpen}
        onDraftChange={setUnidadMedidaDraft}
        onCreateTipoUnidad={crearTipoUnidadMedida}
        onSubmit={() => void guardarUnidadMedida()}
        onEdit={editarUnidadMedida}
        onReset={() => setUnidadMedidaDraft(unidadMedidaDraftInicial)}
        onInactivate={inactivarUnidadMedida}
        onDelete={setUnidadDeleteTarget}
      />

      <AlertDialog open={Boolean(unidadDeleteTarget)} onOpenChange={(open) => !open && setUnidadDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar unidad de medida</AlertDialogTitle>
            <AlertDialogDescription>
              {unidadDeleteTarget
                ? `Se eliminara la unidad ${unidadDeleteTarget.nombre} (${unidadDeleteTarget.codigo}). Esta accion no se puede deshacer.`
                : 'Esta accion no se puede deshacer.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={unidadDeleteBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={unidadDeleteBusy}
              onClick={(event) => {
                event.preventDefault();
                void confirmarEliminarUnidadMedida();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {unidadDeleteBusy ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <InventarioComprobanteEntradaVistaModal
        open={comprobanteVistaOpen}
        recepcionId={comprobanteVistaId}
        onConfirmarComprobante={confirmarComprobanteMovimiento}
        confirmandoIds={confirmandoComprobanteIds}
        onCambio={sincronizarTrasCambioComprobante}
        onOpenChange={(open) => {
          setComprobanteVistaOpen(open);
          if (!open) setComprobanteVistaId(null);
        }}
      />

      <InventarioReporteKardexModal
        open={reporteKardexOpen}
        recepcionId={reporteKardexRecepcionId}
        nombreCorporativo={nombreCorporativoImpresion}
        onOpenChange={(open) => {
          setReporteKardexOpen(open);
          if (!open) setReporteKardexRecepcionId(null);
        }}
      />

      <InventarioComprobanteEntradaModal
        open={comprobanteEntradaOpen}
        data={comprobanteEntradaData}
        documentoSoporte={comprobanteEntradaDoc}
        nombreCorporativo={nombreCorporativoImpresion}
        recepcionAutomatica={config?.compras?.recepcionAutomatica === true}
        onOpenChange={(open) => {
          setComprobanteEntradaOpen(open);
          if (!open) {
            setComprobanteEntradaData(null);
            setComprobanteEntradaDoc(null);
          }
        }}
      />

    </div>
  );
}
