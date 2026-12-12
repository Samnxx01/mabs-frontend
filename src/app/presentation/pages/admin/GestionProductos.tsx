import { ProductoEdicionDialog } from './productos/ProductoEdicionDialog';
import { CategoriasGestionDialogos } from './productos/CategoriasGestionDialogos';
/** @module Vista de GestionProductos. Renderiza el contrato del hook y conecta eventos visuales. */
import { useGestionProductosPantalla } from '@/app/hooks/productos/useGestionProductosVista';
import Precarga from '@/app/presentation/components/common/Precarga';
import { GovernedButton,PRODUCT_ACTION_IDS } from "@/app/presentation/actions";
import AuditoriaCrudButton from "@/app/presentation/components/auditoria/AuditoriaCrudButton";
import ImagenDinamica from "@/app/presentation/components/common/ImagenDinamica";
import ModuleHelpButton from "@/app/presentation/components/common/ModuleHelpButton";
import CategoriaImagenModal from "@/app/presentation/pages/admin/components/CategoriaImagenModal";
import { ConfigCatalogoProductosTrigger } from "@/app/presentation/pages/admin/components/ConfigCatalogoProductosTrigger";
import ProductoImagenCardModal from "@/app/presentation/pages/admin/components/ProductoImagenCardModal";
import { backendId,PLACEHOLDER } from "@/app/services/admin/gestionProductosDatosService";
import { contarImagenCategorias,contarImagenProductos } from "@/app/services/admin/gestionProductosVistaService";
import { lazy,Suspense } from "react";
import { BTN_GHOST_ACCENT } from "@/app/utils/buttonStyles";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft,ChevronRight,CircleHelp,DollarSign,Eye,FolderTree,Hash,Pencil,Plus,Radio,RefreshCw,Ruler,Search,Settings2,Trash2 } from "lucide-react";
// Diálogos pesados: se descargan y montan la primera vez que se abren.
const AlcanceReglasProductosModal = lazy(() => import('@/app/presentation/pages/admin/components/reglas-contables/AlcanceReglasProductosModal'));
const ConfigCatalogoProductosModal = lazy(() => import('@/app/presentation/pages/admin/components/ConfigCatalogoProductosModal'));
const ReglasContablesModal = lazy(() => import('@/app/presentation/pages/admin/components/ReglasContablesModal'));
const ReglasVentasModal = lazy(() => import('@/app/presentation/pages/admin/components/ReglasVentasModal'));
const VentaWompiSecuenciaModal = lazy(() => import('@/app/presentation/pages/admin/components/VentaWompiSecuenciaModal'));
const PRODUCTOS_POR_PAGINA_OPCIONES = [10, 25, 50] as const;

/**
 * Capas y carga:
 * - Carga de la pantalla: lazy por el componentMap de router/LayoutRoutes (alias → ProductosPrivado → este archivo).
 * - Componente → hook productos/useGestionProductosPantalla (useGestionProductos: datos y acciones;
 *   useGestionProductosVista: eventos de la vista)
 *   → services (productosService, inventarioService, reglasContablesService, reglasVentasService,
 *   pipelineBComisionService) → cliente HTTP (services/api) y socket único (socket/socketService).
 * - Al montar, en paralelo: productos de venta, catálogo, categorías, tipos, unidades, stock actual, reglas contables,
 *   reglas de venta y monedas (useGestionProductos, loadData) más límites del catálogo (useProductoCatalogoConfig).
 *   Aparte, los dos diálogos de imagen leen su tamaño global. Tipos de regla de venta: al abrir un formulario.
 * - Cascadas: guardar → media (una a una) → recarga completa; crear categorías es secuencial.
 * - Recarga: evento de inventario por socket (recarga todo), sincronizar y guardados. Filtros y paginación son
 *   locales sobre la lista completa; sin caché de datos.
 * - Bajo demanda: alcance de reglas, configuración del catálogo, reglas contables, reglas de venta y secuencias.
 */
export default function GestionProductos() {
  const modelo = useGestionProductosPantalla();
  const {
    vista,
    dialogos,
    realtimeConnected,
    query,
    categoriaFiltro,
    estadoFiltro,
    setPage,
    pageSize,
    loading,
    openProductHelpDialog,
    setOpenProductHelpDialog,
    setOpenCategoriesListDialog,
    openTypeDialog,
    setOpenTypeDialog,
    productos,
    categorias,
    tiposProducto,
    openReglasVentasModal,
    setOpenReglasVentasModal,
    openCatalogoConfigModal,
    setOpenCatalogoConfigModal,
    imagenCardTarget,
    setImagenCardTarget,
    categoriaImagenTarget,
    setCategoriaImagenTarget,
    openVentaWompiSecuenciaModal,
    setOpenVentaWompiSecuenciaModal,
    openAlcanceReglasModal,
    setOpenAlcanceReglasModal,
    openReglasContablesModal,
    setOpenReglasContablesModal,
    reencolandoPipelineB,
    seleccionados,
    aplicandoMasivo,
    setTiposReglaVentaRefreshKey,
    reloadLimitesCatalogo,
    typeSaving,
    tipoEditandoId,
    typeForm,
    setTypeForm,
    loadData,
    filtered,
    totalPaginas,
    paginaActual,
    inicioPagina,
    productosPagina,
    obtenerStockKardexSku,
    abrirCrearCategoriaPadre,
    closeTypeDialog,
    openAdd,
    openEdit,
    openView,
    openDelete,
    onTogglePublished,
    onToggleDestacado,
    onToggleAfectaInventario,
    alternarSeleccion,
    aplicarAfectaInventarioMasivo,
    aplicarEstadoVentaMasivo,
    onCreateType,
    editarTipoProducto,
    eliminarTipoProducto,
    onSyncCollection,
    reencolarPipelineB,
  } = modelo;
  return (
    <div className="p-3 sm:p-4 md:p-6 lg:p-8">
      <div className="mb-5 flex flex-col gap-4 border-b pb-4 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-foreground md:text-3xl">Gestión de Productos</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className={realtimeConnected
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-amber-500/60 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'}
              onClick={vista.onRealtimeClick}
              title={realtimeConnected ? 'Productos sincronizados en tiempo real' : 'Reconectar visualización en tiempo real'}
            >
              <Radio className={`mr-2 h-4 w-4 ${realtimeConnected ? 'animate-pulse' : ''}`} />
              Visualización en tiempo real
            </Button>
            <ModuleHelpButton id="btn-ayuda-modulo-productos" title="Ayuda de Gestión de Productos" description="Administra catálogo, inventario, publicación, reglas contables, reglas de venta, categorías y secuencias." details={["Las reglas contables determinan impuestos y su desglose.", "Las reglas de venta determinan comisiones.", "Sincronizar actualiza relaciones del catálogo.", "Reencolar recupera comisiones pendientes del Pipeline B."]} />
          </div>
        </div>
        <div className="grid w-full grid-cols-1 gap-2 min-[420px]:grid-cols-2 md:grid-cols-3 xl:flex xl:flex-wrap xl:items-center [&>*]:h-auto [&>*]:min-h-10 [&>*]:w-full [&>*]:whitespace-normal xl:[&>*]:w-auto">
          <GovernedButton actionId={PRODUCT_ACTION_IDS.MANAGE_RULE_SCOPE}
            variant="outline"
            onClick={() => setOpenAlcanceReglasModal(true)}
            className="flex items-center gap-2 rounded-lg"
          >
            <Settings2 className="h-4 w-4" />
            Alcance reglas
          </GovernedButton>
          <ConfigCatalogoProductosTrigger actionId={PRODUCT_ACTION_IDS.MANAGE_CATALOG_CONFIG} onClick={() => setOpenCatalogoConfigModal(true)} />
          <GovernedButton actionId={PRODUCT_ACTION_IDS.MANAGE_SALES_SEQUENCE}
            variant="outline"
            onClick={() => setOpenVentaWompiSecuenciaModal(true)}
            className="flex items-center gap-2 rounded-lg"
          >
            <Hash className="h-4 w-4" />
            Secuencia ventas
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.MANAGE_SALES_RULES}
            variant="outline"
            onClick={() => setOpenReglasVentasModal(true)}
            className="flex items-center gap-2 rounded-lg"
          >
            <Settings2 className="h-4 w-4" />
            Reglas Ventas
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.SYNC}
            variant="outline"
            onClick={() => { void onSyncCollection(); }}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Sincronizar
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.VIEW_CATEGORIES} variant="outline" onClick={() => setOpenCategoriesListDialog(true)} className="flex items-center gap-2 rounded-lg">
            <FolderTree className="h-4 w-4" />
            Ver Categorias
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.CREATE_CATEGORY} variant="outline" onClick={abrirCrearCategoriaPadre} className="rounded-lg">
            Crear Categoría Padre
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.MANAGE_ACCOUNTING_RULES}
            variant="outline"
            onClick={() => setOpenReglasContablesModal(true)}
            className="flex items-center gap-2 rounded-lg"
          >
            <DollarSign className="h-4 w-4" />
            Reglas contables
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.REQUEUE_PIPELINE_B}
            variant="outline"
            onClick={() => { void reencolarPipelineB(); }}
            disabled={reencolandoPipelineB}
            className="flex items-center gap-2 rounded-lg"
          >
            <RefreshCw className={`h-4 w-4 ${reencolandoPipelineB ? 'animate-spin' : ''}`} />
            Reencolar
          </GovernedButton>
          <GovernedButton
            id="btn-parametrizar-tipos-producto"
            actionId={PRODUCT_ACTION_IDS.MANAGE_PRODUCT_TYPES}
            variant="outline"
            onClick={() => setOpenTypeDialog(true)}
            className="flex items-center gap-2 rounded-lg"
          >
            <Settings2 className="h-4 w-4" />
            Parametrizar tipos
          </GovernedButton>
          <GovernedButton actionId={PRODUCT_ACTION_IDS.CREATE_PRODUCT} onClick={openAdd} className="flex items-center gap-2 rounded-lg">
            <Plus className="h-5 w-5" />
            Agregar Producto
          </GovernedButton>
        </div>
      </div>

      <div className="mb-5 flex w-full flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xl">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar producto por nombre, categoría o SKU..."
            value={query}
            onChange={(e) => vista.onBuscar(e.target.value)}
            className="h-10 rounded-lg pl-10 shadow-sm"
          />
        </div>
        <select
          aria-label="Filtrar por categoría"
          value={categoriaFiltro}
          onChange={(e) => vista.onFiltrarCategoria(e.target.value)}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm sm:w-64"
        >
          <option value="">Todas las categorías</option>
          {vista.categoriasPadreOrdenadas()
            .map((categoria) => (
              <option key={backendId(categoria)} value={backendId(categoria)}>{categoria.nombre}</option>
            ))}
        </select>
        <select
          aria-label="Filtrar por estado"
          value={estadoFiltro}
          onChange={(e) => vista.onFiltrarEstado(e.target.value)}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm sm:w-44"
        >
          <option value="">Todos los estados</option>
          <option value="ACTIVOS">Activos</option>
          <option value="INACTIVOS">Inactivos</option>
        </select>
        {categoriaFiltro || estadoFiltro ? (
          <Button type="button" variant="ghost" size="sm" onClick={vista.onLimpiarFiltros}>
            Limpiar
          </Button>
        ) : null}
      </div>

      {seleccionados.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-2 text-sm">
          <span className="font-medium">{seleccionados.size} producto(s) seleccionado(s)</span>
          <Button size="sm" disabled={aplicandoMasivo} onClick={() => void aplicarEstadoVentaMasivo('imagenes', true)}>Activar imágenes</Button>
          <Button size="sm" variant="outline" disabled={aplicandoMasivo} onClick={() => void aplicarEstadoVentaMasivo('imagenes', false)}>Desactivar imágenes</Button>
          <Button size="sm" disabled={aplicandoMasivo} onClick={() => void aplicarEstadoVentaMasivo('relaciones', true)}>Activar relaciones de venta</Button>
          <Button size="sm" variant="outline" disabled={aplicandoMasivo} onClick={() => void aplicarEstadoVentaMasivo('relaciones', false)}>Desactivar relaciones de venta</Button>
          <Button size="sm" disabled={aplicandoMasivo} onClick={() => { void aplicarAfectaInventarioMasivo(true); }}>
            Activar afecta inventario
          </Button>
          <Button size="sm" variant="outline" disabled={aplicandoMasivo} onClick={() => { void aplicarAfectaInventarioMasivo(false); }}>
            Desactivar afecta inventario
          </Button>
          <Button size="sm" variant="ghost" disabled={aplicandoMasivo} onClick={vista.onLimpiarSeleccion}>
            Limpiar selección
          </Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border bg-card shadow-sm">
        <Table className="min-w-[1150px]">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="w-10">
                <input
                  type="checkbox"
                  aria-label={`Seleccionar los ${filtered.length} productos del filtro`}
                  title={`Seleccionar los ${filtered.length} productos del filtro`}
                  checked={vista.todosSeleccionados}
                  onChange={(e) => vista.onSeleccionarTodos(e.target.checked)}
                />
              </TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Categoría</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead>Stock Kardex</TableHead>
                <TableHead>Colores</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Afecta inventario</TableHead>
                <TableHead>Destacado</TableHead>
                <TableHead>Publicado</TableHead>
                <TableHead className="text-right">Acción</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={12} className="py-8 text-center text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando productos" /></TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={12} className="py-8 text-center text-muted-foreground">No hay productos para mostrar.</TableCell>
              </TableRow>
            ) : productosPagina.map((producto) => (
              <TableRow key={producto.id} className="hover:bg-accent/50">
                <TableCell className="w-10">
                  <input
                    type="checkbox"
                    aria-label={`Seleccionar ${producto.nombre}`}
                    checked={seleccionados.has(producto.id)}
                    onChange={() => alternarSeleccion(producto.id)}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <ImagenDinamica
                      src={producto.imagen || PLACEHOLDER}
                      alt={producto.nombre}
                      className="h-10 w-10 rounded border object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = PLACEHOLDER;
                      }}
                    />
                    <div>
                      <p className="text-sm font-medium">{producto.nombre}</p>
                      <p className="text-xs text-muted-foreground">{producto.sku || producto.id}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{producto.categoria}</TableCell>
                <TableCell>{producto.tipo}</TableCell>
                <TableCell>{producto.unidadMedida}</TableCell>
                <TableCell>{obtenerStockKardexSku(producto.sku).toLocaleString('es-CO')}</TableCell>
                <TableCell>{producto.cantidadColoresRender}</TableCell>
                <TableCell className="font-semibold text-primary">${Number(producto.precio || 0).toFixed(2)} {producto.moneda}</TableCell>
                <TableCell>
                  <Switch checked={producto.afectaInventario} onCheckedChange={() => { void onToggleAfectaInventario(producto); }} />
                </TableCell>
                <TableCell>
                  <Switch checked={producto.destacado} onCheckedChange={() => { void onToggleDestacado(producto); }} />
                </TableCell>
                <TableCell>
                  <Switch checked={producto.publicado} onCheckedChange={() => { void onTogglePublished(producto); }} />
                </TableCell>
                <TableCell className="space-x-1 text-right">
                  <Button variant="ghost" size="icon" className={`h-8 w-8 ${BTN_GHOST_ACCENT}`} onClick={() => openEdit(producto)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-8 w-8 ${BTN_GHOST_ACCENT}`}
                    title={producto.imagenCard ? 'Tamaño de imagen (personalizado)' : 'Tamaño de imagen en la tarjeta'}
                    disabled={!producto.productoVentaRelacionId}
                    onClick={() => setImagenCardTarget({
                      relacionId: producto.productoVentaRelacionId,
                      nombre: producto.nombre,
                      imagenCard: producto.imagenCard ?? null,
                    })}
                  >
                    <Ruler className={`h-4 w-4 ${producto.imagenCard ? 'text-primary' : ''}`} />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-secondary hover:bg-secondary/10" onClick={() => { void openView(producto); }}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <AuditoriaCrudButton entidad="PRODUCTO" entidadId={backendId(producto)} titulo={`Auditoría de ${producto.nombre}`} />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => openDelete(producto)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {!loading && filtered.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            Mostrando {inicioPagina + 1}–{Math.min(inicioPagina + pageSize, filtered.length)} de {filtered.length} productos
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Por página
              <select
                value={pageSize}
                onChange={(e) => vista.onPageSize(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
              >
                {PRODUCTOS_POR_PAGINA_OPCIONES.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <span className="text-xs text-muted-foreground">Página {paginaActual} de {totalPaginas}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, paginaActual - 1))}
                disabled={paginaActual === 1}
                aria-label="Página anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPaginas, paginaActual + 1))}
                disabled={paginaActual === totalPaginas}
                aria-label="Página siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <CategoriaImagenModal
        target={categoriaImagenTarget}
        {...contarImagenCategorias(categorias, categoriaImagenTarget?.entidad)}
        onClose={() => setCategoriaImagenTarget(null)}
        onSaved={vista.onImagenCategoriaGuardada}
      />

      <ProductoImagenCardModal
        target={imagenCardTarget}
        // Solo productos de venta (productoVentaRelacion): `productosCatalogo` trae también los SKU de inventario.
        {...contarImagenProductos(productos)}
        onClose={() => setImagenCardTarget(null)}
        onSaved={vista.onImagenProductoGuardada}
      />

      <ProductoEdicionDialog modelo={modelo} />

      <Dialog open={openProductHelpDialog} onOpenChange={setOpenProductHelpDialog}>
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(672px,calc(100vw-3rem))]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CircleHelp className="h-5 w-5 text-primary" />
              Ayuda del formulario de productos
            </DialogTitle>
            <DialogDescription>
              Completa la información necesaria para publicar y vender un producto en el catálogo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2 text-sm sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="font-medium">Identificación</p>
              <p className="mt-1 text-muted-foreground">Asigna el nombre y selecciona el producto con SKU y stock disponible.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Clasificación</p>
              <p className="mt-1 text-muted-foreground">Selecciona tipo, categoría y subcategoría para organizar el catálogo.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Precio y moneda</p>
              <p className="mt-1 text-muted-foreground">Define el precio, la moneda utilizada por el carrito y la unidad de medida.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Reglas del producto</p>
              <p className="mt-1 text-muted-foreground">Activa las reglas contables y de venta que deben calcularse al agregar el producto al carrito.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Imágenes</p>
              <p className="mt-1 text-muted-foreground">Agrega una URL principal o carga hasta cuatro archivos para presentar el producto.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Venta y visibilidad</p>
              <p className="mt-1 text-muted-foreground">“Maneja ventas” vincula el producto al flujo comercial y “Destacado” lo muestra en el inicio.</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setOpenProductHelpDialog(false)}>Entendido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CategoriasGestionDialogos modelo={modelo} />

      <Dialog open={openTypeDialog} onOpenChange={(open) => (open ? setOpenTypeDialog(true) : closeTypeDialog())}>
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(768px,calc(100vw-3rem))]">
          <DialogHeader>
            <DialogTitle>Parametrizar Tipos de Producto</DialogTitle>
            <DialogDescription>Consulta, crea, edita o desactiva los tipos disponibles.</DialogDescription>
          </DialogHeader>

          <div className="max-h-56 overflow-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tiposProducto.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                      No hay tipos parametrizados.
                    </TableCell>
                  </TableRow>
                ) : tiposProducto.map((tipo) => (
                  <TableRow key={backendId(tipo)}>
                    <TableCell className="font-medium">{tipo.nombre}</TableCell>
                    <TableCell>{tipo.codigo}</TableCell>
                    <TableCell>{tipo.descripcion || 'Sin descripción'}</TableCell>
                    <TableCell className="space-x-1 text-right">
                      <GovernedButton
                        id={`btn-editar-tipo-producto-${backendId(tipo)}`}
                        actionId={PRODUCT_ACTION_IDS.UPDATE_PRODUCT_TYPE}
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => editarTipoProducto(tipo)}
                      >
                        <Pencil className="h-4 w-4" />
                      </GovernedButton>
                      <GovernedButton
                        id={`btn-desactivar-tipo-producto-${backendId(tipo)}`}
                        actionId={PRODUCT_ACTION_IDS.DELETE_PRODUCT_TYPE}
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => { void eliminarTipoProducto(tipo); }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </GovernedButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold">{tipoEditandoId ? 'Editar tipo' : 'Crear tipo'}</h3>
            <div className="space-y-2">
              <Label htmlFor="tipo-nombre">Nombre</Label>
              <Input
                id="tipo-nombre"
                value={typeForm.nombre || ''}
                onChange={(e) => setTypeForm((prev) => ({ ...prev, nombre: e.target.value }))}
                placeholder="Ej: BONO"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tipo-codigo">Codigo</Label>
              <Input
                id="tipo-codigo"
                value={typeForm.codigo || ''}
                onChange={(e) => setTypeForm((prev) => ({ ...prev, codigo: e.target.value.toUpperCase() }))}
                placeholder="Se genera desde el nombre si lo dejas vacio"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gestion-tipo-inventario">Afecta inventario *</Label>
              <select id="gestion-tipo-inventario" className="w-full rounded-md border bg-background p-2"
                value={typeForm.afectaInventario === undefined ? '' : String(typeForm.afectaInventario)}
                onChange={(e) => setTypeForm(prev => ({ ...prev, afectaInventario: e.target.value === '' ? undefined : e.target.value === 'true' }))}>
                <option value="">Selecciona una opcion</option>
                <option value="true">Si, descuenta cantidades del inventario</option>
                <option value="false">No afecta inventario</option>
              </select>
              <Label htmlFor="tipo-descripcion">Descripcion</Label>
              <Textarea
                id="tipo-descripcion"
                value={typeForm.descripcion || ''}
                onChange={(e) => setTypeForm((prev) => ({ ...prev, descripcion: e.target.value }))}
                rows={3}
                placeholder="Descripcion opcional del tipo"
              />
            </div>
          </div>

          <DialogFooter>
            {tipoEditandoId && (
              <Button id="btn-cancelar-edicion-tipo-producto" variant="outline" onClick={vista.onCancelarEdicionTipo}>
                Cancelar edición
              </Button>
            )}
            <Button id="btn-cerrar-crud-tipos-producto" variant="outline" onClick={closeTypeDialog}>Cerrar</Button>
            <GovernedButton
              id={tipoEditandoId ? 'btn-guardar-tipo-producto' : 'btn-crear-tipo-producto'}
              actionId={tipoEditandoId
                ? PRODUCT_ACTION_IDS.UPDATE_PRODUCT_TYPE
                : PRODUCT_ACTION_IDS.CREATE_PRODUCT_TYPE}
              onClick={() => { void onCreateType(); }}
              disabled={typeSaving}
            >
              {typeSaving ? 'Guardando...' : tipoEditandoId ? 'Guardar cambios' : 'Crear Tipo'}
            </GovernedButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Suspense fallback={null}>
        {dialogos.reglasVentas && (
          <ReglasVentasModal
            open={openReglasVentasModal}
            onOpenChange={setOpenReglasVentasModal}
            onChanged={() => {
              setTiposReglaVentaRefreshKey((k) => k + 1);
              void loadData();
            }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.catalogo && (
          <ConfigCatalogoProductosModal
            open={openCatalogoConfigModal}
            onOpenChange={setOpenCatalogoConfigModal}
            onSaved={() => { void reloadLimitesCatalogo(); }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.secuencia && (
          <VentaWompiSecuenciaModal
            open={openVentaWompiSecuenciaModal}
            onOpenChange={setOpenVentaWompiSecuenciaModal}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.alcance && (
          <AlcanceReglasProductosModal
            open={openAlcanceReglasModal}
            onOpenChange={setOpenAlcanceReglasModal}
            onSaved={() => { void loadData(); }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.reglasContables && (
          <ReglasContablesModal
            open={openReglasContablesModal}
            onOpenChange={setOpenReglasContablesModal}
            onReglasActualizadas={() => { void loadData(); }}
          />
        )}
      </Suspense>
    </div>
  );
}

