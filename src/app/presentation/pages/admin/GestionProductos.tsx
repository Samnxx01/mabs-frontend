/** @module Vista de GestionProductos. Renderiza el contrato del hook y conecta eventos visuales. */
import Precarga from '@/app/presentation/components/common/Precarga'; import { useGestionProductos } from '@/app/hooks/useGestionProductos';
import { GovernedButton,PRODUCT_ACTION_IDS } from "@/app/presentation/actions";
import AuditoriaCrudButton from "@/app/presentation/components/auditoria/AuditoriaCrudButton";
import ArchivoVistaPrevia from "@/app/presentation/components/common/ArchivoVistaPrevia";
import ImagenDinamica from "@/app/presentation/components/common/ImagenDinamica";
import ModuleHelpButton from "@/app/presentation/components/common/ModuleHelpButton";
import VistaPreviaMedia from "@/app/presentation/components/common/VistaPreviaMedia";
import CategoriaImagenModal from "@/app/presentation/pages/admin/components/CategoriaImagenModal";
import ConfigCatalogoProductosModal,{ ConfigCatalogoProductosTrigger } from "@/app/presentation/pages/admin/components/ConfigCatalogoProductosModal";
import ProductoImagenCardModal from "@/app/presentation/pages/admin/components/ProductoImagenCardModal";
import ProductoImagenesGaleria from "@/app/presentation/pages/admin/components/ProductoImagenesGaleria";
import AlcanceReglasProductosModal from "@/app/presentation/pages/admin/components/reglas-contables/AlcanceReglasProductosModal";
import ReglasContablesModal from "@/app/presentation/pages/admin/components/ReglasContablesModal";
import ReglasVentasModal from "@/app/presentation/pages/admin/components/ReglasVentasModal";
import VentaWompiSecuenciaModal from "@/app/presentation/pages/admin/components/VentaWompiSecuenciaModal";
import { GobernanzaModuloSearchableSelect } from "@/app/presentation/pages/admin/gobernanza/GobernanzaModuloSearchableSelect";
import { backendId,mediaSrc,monedaCopId,PLACEHOLDER,ProductRow } from "@/app/services/admin/gestionProductosDatosService";
import { type BackendCategoria,esCategoriaPadre,esSubcategoriaDe } from "@/app/services/productosService";
import { etiquetaCampoValorReglaVentaProducto,placeholderValorPorComportamiento,reglaVentaPermiteValorEnProducto,resolverComportamientoDesdeReglaVenta,resumenValorReglaVenta } from "@/app/services/reglasVentasService";
import { reconectarSocket } from "@/app/socket/socketService";
import { BTN_GHOST_ACCENT } from "@/app/utils/buttonStyles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft,ChevronRight,CircleHelp,DollarSign,Eye,FolderTree,Hash,Pencil,Plus,Radio,RefreshCw,Ruler,Search,Settings2,Star,Trash2,X } from "lucide-react";
import { toast } from "react-toastify";
const PRODUCTOS_POR_PAGINA_OPCIONES = [10, 25, 50] as const;
const mediaRowId = (item: { iud?: string; _id?: string; url?: string }): string =>
  String(item.iud || item._id || item.url || '');

export default function GestionProductos() {
  const {
    onMediaSubcategoriaChange,
    realtimeConnected,
    query,
    setQuery,
    categoriaFiltro,
    setCategoriaFiltro,
    estadoFiltro,
    setEstadoFiltro,
    setPage,
    pageSize,
    setPageSize,
    loading,
    saving,
    dialogType,
    openDialog,
    setOpenDialog,
    openProductHelpDialog,
    setOpenProductHelpDialog,
    openCategoriesListDialog,
    setOpenCategoriesListDialog,
    openCategoryDialog,
    setOpenCategoryDialog,
    openTypeDialog,
    setOpenTypeDialog,
    categoryQuery,
    setCategoryQuery,
    productos,
    setProductos,
    setProductosCatalogo,
    categorias,
    setCategorias,
    tiposProducto,
    unidadesMedida,
    reglasContables,
    reglasVentas,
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
    setSeleccionados,
    aplicandoMasivo,
    setTiposReglaVentaRefreshKey,
    limitesCatalogo,
    reloadLimitesCatalogo,
    MAX_PRODUCT_IMAGES,
    tiposReglaVenta,
    selected,
    form,
    setForm,
    pendingMedia,
    categorySaving,
    categoryMediaFile,
    categoryMediaDuration,
    typeSaving,
    tipoEditandoId,
    setTipoEditandoId,
    categoryForm,
    setCategoryForm,
    categoryCreateMode,
    categoriaPadreSeleccionadaId,
    setCategoriaPadreSeleccionadaId,
    subcategoriasDraft,
    setSubcategoriasDraft,
    categoriaEdit,
    setCategoriaEdit,
    categoriaEditForm,
    setCategoriaEditForm,
    categoriaEditSaving,
    categoriaEditMediaFile,
    categoriaEditMediaDuration,
    categoriaEliminandoId,
    abrirEditarCategoria,
    guardarCategoriaEdit,
    eliminarCategoria,
    typeForm,
    setTypeForm,
    loadData,
    clearMediaSelection,
    activeExistingImages,
    activeExistingVideos,
    pendingVideosCount,
    totalImagesCount,
    totalVideosCount,
    remainingImageSlots,
    markMediaForRemoval,
    removePendingMedia,
    imagenUrlInputValue,
    filtered,
    totalPaginas,
    paginaActual,
    inicioPagina,
    productosPagina,
    obtenerStockKardexSku,
    productosConSku,
    precioMinimoCatalogo,
    monedasCatalogoActivas,
    detalleUnidadMedida,
    syncColoresPermitidos,
    filteredCategorias,
    closeDialog,
    closeCategoryDialog,
    abrirCrearCategoriaPadre,
    abrirImagenCategoria,
    abrirCrearSubcategoria,
    onCategoryMediaFileChange,
    onCategoriaEditMediaFileChange,
    closeTypeDialog,
    onSelectProductSku,
    onProductMediaFilesChange,
    onCantidadColoresChange,
    onColorPermitidoChange,
    openAdd,
    onReglaContableChange,
    onReglaVentaChange,
    onReglaVentaValorChange,
    openEdit,
    openView,
    openDelete,
    onTogglePublished,
    onToggleDestacado,
    onToggleAfectaInventario,
    alternarSeleccion,
    aplicarAfectaInventarioMasivo,
    onSave,
    onEliminar,
    onDelete,
    onCreateCategory,
    onCreateType,
    editarTipoProducto,
    eliminarTipoProducto,
    current,
    onSyncCollection,
    reencolarPipelineB,
  } = useGestionProductos();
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
              onClick={() => {
                if (!realtimeConnected) reconectarSocket();
                toast.info(realtimeConnected ? 'Visualización en tiempo real activa.' : 'Conexión en tiempo real inactiva. Intentando reconectar...');
              }}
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
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            className="h-10 rounded-lg pl-10 shadow-sm"
          />
        </div>
        <select
          aria-label="Filtrar por categoría"
          value={categoriaFiltro}
          onChange={(e) => { setCategoriaFiltro(e.target.value); setPage(1); }}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm sm:w-64"
        >
          <option value="">Todas las categorías</option>
          {categorias
            .filter(esCategoriaPadre)
            .slice()
            .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')))
            .map((categoria) => (
              <option key={backendId(categoria)} value={backendId(categoria)}>{categoria.nombre}</option>
            ))}
        </select>
        <select
          aria-label="Filtrar por estado"
          value={estadoFiltro}
          onChange={(e) => { setEstadoFiltro(e.target.value as '' | 'ACTIVOS' | 'INACTIVOS'); setPage(1); }}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm sm:w-44"
        >
          <option value="">Todos los estados</option>
          <option value="ACTIVOS">Activos</option>
          <option value="INACTIVOS">Inactivos</option>
        </select>
        {categoriaFiltro || estadoFiltro ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => { setCategoriaFiltro(''); setEstadoFiltro(''); setPage(1); }}>
            Limpiar
          </Button>
        ) : null}
      </div>

      {seleccionados.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-2 text-sm">
          <span className="font-medium">{seleccionados.size} producto(s) seleccionado(s)</span>
          <Button size="sm" disabled={aplicandoMasivo} onClick={() => { void aplicarAfectaInventarioMasivo(true); }}>
            Activar afecta inventario
          </Button>
          <Button size="sm" variant="outline" disabled={aplicandoMasivo} onClick={() => { void aplicarAfectaInventarioMasivo(false); }}>
            Desactivar afecta inventario
          </Button>
          <Button size="sm" variant="ghost" disabled={aplicandoMasivo} onClick={() => setSeleccionados(new Set())}>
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
                  checked={filtered.length > 0 && filtered.every((producto) => seleccionados.has(producto.id))}
                  onChange={(e) => setSeleccionados(e.target.checked ? new Set(filtered.map((producto) => producto.id)) : new Set())}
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
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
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
        totalItems={categorias.filter((c) => (Number(c.nivel) === 2) === (categoriaImagenTarget?.entidad === 'subcategoria')).length}
        itemsPersonalizados={categorias.filter((c) => (Number(c.nivel) === 2) === (categoriaImagenTarget?.entidad === 'subcategoria') && c.imagenCard).length}
        onClose={() => setCategoriaImagenTarget(null)}
        onSaved={(entidad, scope, itemId, config) => {
          const esEntidad = (c: BackendCategoria): boolean => (Number(c.nivel) === 2) === (entidad === 'subcategoria');
          setCategorias((prev) => prev.map((c) => {
            if (scope === 'todos') return esEntidad(c) ? { ...c, imagenCard: null } : c;
            return backendId(c) === itemId ? { ...c, imagenCard: config as BackendCategoria['imagenCard'] } : c;
          }));
        }}
      />

      <ProductoImagenCardModal
        target={imagenCardTarget}
        // Solo productos de venta (productoVentaRelacion): `productosCatalogo` trae también los SKU de inventario.
        totalProductos={productos.filter((item) => item.productoVentaRelacionId).length}
        productosPersonalizados={productos.filter((item) => item.productoVentaRelacionId && item.imagenCard).length}
        onClose={() => setImagenCardTarget(null)}
        onSaved={(scope, relacionId, config) => {
          const aplicar = (items: ProductRow[]): ProductRow[] => items.map((item) => (
            scope === 'todos'
              ? { ...item, imagenCard: null }
              : item.productoVentaRelacionId === relacionId ? { ...item, imagenCard: config } : item
          ));
          setProductos(aplicar);
          setProductosCatalogo(aplicar);
        }}
      />

      <Dialog open={openDialog} onOpenChange={(open) => (open ? setOpenDialog(true) : closeDialog())}>
        <DialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] lg:w-[min(1200px,calc(100vw-3rem))]">
          <DialogHeader className="shrink-0 border-b px-3 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-col gap-3 pr-8 sm:flex-row sm:items-center sm:justify-between">
              <DialogTitle>
                {dialogType === 'add' ? 'Agregar Nuevo Producto' : dialogType === 'edit' ? 'Editar Producto' : dialogType === 'view' ? 'Detalle del Producto' : 'Eliminar o desactivar producto'}
              </DialogTitle>
              {dialogType !== 'delete' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-2 sm:w-auto"
                  onClick={() => setOpenProductHelpDialog(true)}
                >
                  <CircleHelp className="h-4 w-4" />
                  Ayuda
                </Button>
              ) : null}
            </div>
          </DialogHeader>

          {dialogType === 'delete' ? (
            <div className="space-y-2 px-6 py-6 text-center text-sm text-muted-foreground">
              <p>¿Qué deseas hacer con "{selected?.nombre}"?</p>
              <p className="text-xs">
                <strong>Desactivar</strong> lo oculta del catálogo y conserva su historial.{' '}
                <strong>Eliminar</strong> lo borra solo si no tiene movimientos de kardex; si los tiene, se desactiva.
              </p>
            </div>
          ) : current ? (
            <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto px-6 py-4">
              <div className="flex flex-col gap-5 md:min-w-[1040px] md:flex-row md:flex-nowrap md:items-start">
                {/* Columna 1: identificación y catálogo */}
                <section className="flex w-full flex-col gap-4 md:w-[min(280px,28%)] md:shrink-0">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre</Label>
                  <Input
                    id="nombre"
                    value={current.nombre}
                    disabled={dialogType === 'view'}
                    maxLength={limitesCatalogo.nombreMax}
                    onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
                  />
                  {dialogType !== 'view' ? (
                    <p className="text-xs text-muted-foreground">
                      {current.nombre.length}/{limitesCatalogo.nombreMax} caracteres
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sku">Producto</Label>
                  {dialogType === 'view' ? (
                    <Input id="sku" value={current.sku} disabled />
                  ) : (
                    <GobernanzaModuloSearchableSelect
                      id="sku"
                      value={form.sku}
                      onValueChange={onSelectProductSku}
                      disabled={productosConSku.length === 0}
                      placeholder={productosConSku.length > 0 ? 'Selecciona producto' : 'No hay productos con stock disponible'}
                      searchPlaceholder="Buscar producto…"
                      emptyMessage="Sin productos que coincidan"
                      options={productosConSku.map((producto) => ({
                        value: producto.sku,
                        searchText: `${producto.nombre} ${producto.sku}`,
                        label: `${producto.nombre} | Stock ${obtenerStockKardexSku(producto.sku).toLocaleString('es-CO')}`,
                      }))}
                    />
                  )}
                  <p className="text-xs text-muted-foreground">
                    {dialogType === 'view' ? detalleUnidadMedida(current.unidadMedida) : detalleUnidadMedida(form.unidadMedida)}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stockKardex">Stock Kardex del SKU</Label>
                  <Input
                    id="stockKardex"
                    type="number"
                    min={0}
                    value={obtenerStockKardexSku(current.sku)}
                    disabled
                    readOnly
                  />
                  <p className="text-xs text-muted-foreground">
                    Calculado desde saldos Kardex por bodega.
                  </p>
                </div>
                <div className="space-y-2">
                  {dialogType === 'view' ? (
                    current.tipo ? (
                      <>
                        <Label htmlFor="tipo">Tipo</Label>
                        <Input id="tipo" value={current.tipo} disabled />
                      </>
                    ) : null
                  ) : (
                    <>
                      {tiposProducto.length > 0 && (
                        <>
                          <Label htmlFor="tipo">Tipo</Label>
                          <select id="tipo" value={form.tipo} onChange={(e) => setForm((prev) => ({ ...prev, tipo: e.target.value }))} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                            <option value="">Selecciona tipo</option>
                            {tiposProducto.map((tipo) => (
                              <option
                                key={backendId(tipo) || tipo.codigo || tipo.nombre}
                                value={tipo.codigo || tipo.nombre}
                              >
                                {tipo.nombre}
                              </option>
                            ))}
                          </select>
                        </>
                      )}
                      <button
                        type="button"
                        className="text-xs text-primary underline underline-offset-4"
                        onClick={() => setOpenTypeDialog(true)}
                      >
                        Crear tipo nuevo
                      </button>
                    </>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="categoria">Categoría padre</Label>
                  {dialogType === 'view' ? (
                    <Input id="categoria" value={current.categoria} disabled />
                  ) : (
                    <select
                      id="categoria"
                      value={form.categoriaId}
                      onChange={(e) => {
                        const id = e.target.value;
                        const categoria = categorias.find((item) => backendId(item) === id);
                        setForm((prev) => ({
                          ...prev,
                          categoriaId: id,
                          categoria: categoria?.nombre || '',
                          subcategoriaId: '',
                          subcategoria: '',
                        }));
                      }}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="">Sin categoría</option>
                      {categorias
                        .filter(esCategoriaPadre)
                        .map((categoria) => (
                          <option key={backendId(categoria)} value={backendId(categoria)}>
                            {categoria.nombre}
                          </option>
                        ))}
                    </select>
                  )}
                  {dialogType !== 'view' && (
                    <button
                      type="button"
                      className="text-xs text-primary underline underline-offset-4"
                      onClick={abrirCrearCategoriaPadre}
                    >
                      Crear categoría nueva
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subcategoria">Subcategoría asociada</Label>
                  {dialogType === 'view' ? (
                    <Input
                      id="subcategoria"
                      value={current.subcategoria || 'Sin subcategoría'}
                      disabled
                    />
                  ) : (
                    <select
                      id="subcategoria"
                      value={form.subcategoriaId}
                      disabled={!form.categoriaId}
                      onChange={(e) => {
                        const id = e.target.value;
                        const subcategoria = categorias.find((item) => backendId(item) === id);
                        setForm((prev) => ({
                          ...prev,
                          subcategoriaId: id,
                          subcategoria: subcategoria?.nombre || '',
                        }));
                      }}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">
                        {form.categoriaId ? 'Sin subcategoría' : 'Selecciona primero la categoría padre'}
                      </option>
                      {categorias
                        .filter((categoria) => esSubcategoriaDe(categoria, form.categoriaId))
                        .map((subcategoria) => (
                          <option key={backendId(subcategoria)} value={backendId(subcategoria)}>
                            {subcategoria.nombre}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="precio">Precio</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="precio"
                      type="number"
                      className="pl-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" onWheel={(e) => e.currentTarget.blur()}
                      min={dialogType !== 'view' && precioMinimoCatalogo > 0 ? precioMinimoCatalogo : undefined}
                      value={current.precio}
                      disabled={dialogType === 'view'}
                      onChange={(e) => setForm((prev) => ({ ...prev, precio: e.target.value }))}
                    />
                  </div>
                  {dialogType !== 'view' && precioMinimoCatalogo > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Precio mínimo del producto en catálogo: ${precioMinimoCatalogo.toLocaleString('es-CO')} {form.moneda || 'COP'}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="moneda">Moneda catálogo / carrito</Label>
                  {dialogType === 'view' ? (
                    <Input id="moneda" value={current.moneda} disabled />
                  ) : (
                    <select
                      id="moneda"
                      value={form.monedaId || monedasCatalogoActivas.find((m) => m.monedas === form.moneda)?.iud || monedasCatalogoActivas.find((m) => m.monedas === form.moneda)?._id || ''}
                      onChange={(e) => {
                        const id = e.target.value;
                        const moneda = monedasCatalogoActivas.find((row) => monedaCopId(row) === id);
                        setForm((prev) => ({
                          ...prev,
                          monedaId: id,
                          moneda: moneda?.monedas || prev.moneda,
                        }));
                      }}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {monedasCatalogoActivas.length === 0 && (
                        <option value="">Sin monedas activas</option>
                      )}
                      {monedasCatalogoActivas.map((moneda) => (
                        <option key={monedaCopId(moneda)} value={monedaCopId(moneda)}>
                          {moneda.monedas}
                          {moneda.activoWompi ? ' · Wompi' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  {dialogType !== 'view' && (
                    <p className="text-xs text-muted-foreground">
                      Referencia a monedasCop (monedaId). Para checkout Wompi requiere activoWompi=true.
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unidadMedida">Unidad medida</Label>
                  {dialogType === 'view' ? (
                    <Input id="unidadMedida" value={current.unidadMedida} disabled />
                  ) : (
                    <select
                      id="unidadMedida"
                      value={form.unidadMedida}
                      onChange={(e) => setForm((prev) => ({ ...prev, unidadMedida: e.target.value }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="UNIDAD">UNIDAD</option>
                      {unidadesMedida.map((unidad) => (
                        <option key={unidad._id || unidad.codigo} value={unidad.codigo}>
                          {unidad.nombre || unidad.codigo}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                </section>

                {/* Columna 2: colores */}
                <section className="flex w-full flex-col gap-4 md:w-[min(280px,28%)] md:shrink-0">
                <div className="space-y-2">
                  <Label htmlFor="cantidadColoresRender">Colores a renderizar</Label>
                  <Input
                    id="cantidadColoresRender"
                    type="number"
                    min={0}
                    max={50}
                    className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    onWheel={(e) => e.currentTarget.blur()}
                    value={current.cantidadColoresRender}
                    disabled={dialogType === 'view'}
                    onChange={(e) => onCantidadColoresChange(Number(e.target.value || 0))}
                  />
                </div>
                {current.cantidadColoresRender > 0 && (
                  <div className="space-y-3 rounded-md border border-border p-3">
                    <Label>Colores permitidos del producto</Label>
                    <div className="flex flex-col gap-3">
                      {syncColoresPermitidos(current.cantidadColoresRender, current.coloresPermitidos).map((color, index) => (
                        <div key={`color-${index}`} className="grid grid-cols-[44px_1fr_92px] items-center gap-2">
                          <Input
                            type="color"
                            value={color.valor}
                            disabled={dialogType === 'view'}
                            onChange={(e) => onColorPermitidoChange(index, 'valor', e.target.value)}
                            className="h-10 p-1"
                          />
                          <Input
                            value={color.nombre}
                            disabled={dialogType === 'view'}
                            onChange={(e) => onColorPermitidoChange(index, 'nombre', e.target.value)}
                            placeholder={`Color ${index + 1}`}
                          />
                          <Input
                            value={color.valor}
                            disabled={dialogType === 'view'}
                            onChange={(e) => onColorPermitidoChange(index, 'valor', e.target.value)}
                            placeholder="#000000"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                </section>

                {/* Columna 3: reglas contables e imagen */}
                <section className="flex w-full flex-col gap-4 md:w-[min(300px,30%)] md:shrink-0">
                <div className="space-y-3 rounded-md border border-border px-3 py-2">
                  <div>
                    <Label>Reglas contables del producto</Label>
                    <p className="text-xs text-muted-foreground">
                      Selecciona las reglas que se calculan para este item en el carrito.
                    </p>
                  </div>
                  {reglasContables.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No hay reglas contables activas.</p>
                  ) : (
                    <div className="flex max-h-48 flex-col gap-2 overflow-y-auto pr-1">
                      {reglasContables.map((regla) => {
                        const codigo = String(regla.codigo || '').toUpperCase();
                        const checked = current.reglasContables.some((item) => item.codigo === codigo && item.aplica !== false);
                        return (
                          <label key={codigo} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={dialogType === 'view'}
                              onChange={(e) => onReglaContableChange(codigo, e.target.checked)}
                            />
                            <span className="min-w-0">
                              <span className="block truncate font-medium">{regla.nombre || codigo}</span>
                              <span className="text-xs text-muted-foreground">{codigo} | {Number(regla.tarifa || 0)}%</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="space-y-3 rounded-md border border-border px-3 py-2">
                  <div>
                    <Label>Reglas de venta del producto</Label>
                    <p className="text-xs text-muted-foreground">
                      Seleccione las reglas que aplican a este producto y asigne el valor (% , cantidad max. u otro).
                      Si la regla esta marcada, el carrito exige ese valor.
                    </p>
                  </div>
                  {reglasVentas.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No hay reglas de venta activas.</p>
                  ) : (
                    <div className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
                      {reglasVentas.map((regla) => {
                        const codigo = String(regla.codigo || '').toUpperCase();
                        const asignada = current.reglasVentas.find((item) => item.codigo === codigo && item.aplica !== false);
                        const checked = Boolean(asignada);
                        const comportamiento = resolverComportamientoDesdeReglaVenta(regla, tiposReglaVenta);
                        const permiteValor = reglaVentaPermiteValorEnProducto(comportamiento);
                        const valorMostrar = Number.isFinite(Number(asignada?.valor))
                          ? Number(asignada?.valor)
                          : NaN;
                        const reglaResumen = { ...regla, valor: valorMostrar };
                        const precioComercial = Number(current.precio || 0);
                        const porcentajeEquivalente = comportamiento === 'DESCUENTO_FIJO'
                          && Number.isFinite(valorMostrar)
                          && precioComercial > 0
                          ? Math.min(100, Math.max(0, (valorMostrar / precioComercial) * 100))
                          : null;
                        const montoDescuento = comportamiento === 'DESCUENTO_PORCENTAJE' && Number.isFinite(valorMostrar) && precioComercial > 0
                          ? Math.round((precioComercial * Math.min(100, Math.max(0, valorMostrar))) / 100)
                          : comportamiento === 'DESCUENTO_FIJO' && Number.isFinite(valorMostrar)
                            ? Math.min(Math.max(0, valorMostrar), precioComercial)
                            : null;
                        const detalleDescuento = montoDescuento !== null && precioComercial > 0
                          ? ` · Descuento: $${montoDescuento.toLocaleString('es-CO')} → precio final $${Math.max(0, precioComercial - montoDescuento).toLocaleString('es-CO')}`
                          : '';
                        return (
                          <div key={codigo} className="rounded-md border px-3 py-2 text-sm">
                            <label className="flex cursor-pointer items-start gap-2">
                              <input
                                type="checkbox"
                                className="mt-1"
                                checked={checked}
                                disabled={dialogType === 'view'}
                                onChange={(e) => onReglaVentaChange(codigo, e.target.checked)}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{regla.nombre || codigo}</span>
                                <span className="text-xs text-muted-foreground">{codigo}</span>
                              </span>
                            </label>
                            {checked && permiteValor ? (
                              <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
                                <Label htmlFor={`regla-venta-valor-${codigo}`} className="shrink-0 text-xs text-muted-foreground">
                                  {etiquetaCampoValorReglaVentaProducto(comportamiento)}
                                </Label>
                                <Input
                                  id={`regla-venta-valor-${codigo}`}
                                  type="number"
                                  min={comportamiento === 'LIMITE_CANTIDAD' ? 1 : 0}
                                  max={comportamiento === 'DESCUENTO_PORCENTAJE'
                                    ? 100
                                    : comportamiento === 'DESCUENTO_FIJO'
                                      ? Math.max(0, Number(current.precio || 0))
                                      : undefined}
                                  step={comportamiento === 'LIMITE_CANTIDAD' ? 1 : comportamiento === 'DESCUENTO_PORCENTAJE' ? 0.01 : 1}
                                  className="h-8 w-28 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" onWheel={(e) => e.currentTarget.blur()}
                                  value={Number.isFinite(Number(asignada?.valor)) ? String(asignada?.valor) : ''}
                                  placeholder={placeholderValorPorComportamiento(comportamiento)}
                                  disabled={dialogType === 'view'}
                                  onChange={(e) => onReglaVentaValorChange(codigo, e.target.value)}
                                />
                                <span className="text-xs text-muted-foreground">
                                  {Number.isFinite(valorMostrar)
                                    ? `En carrito: ${resumenValorReglaVenta(reglaResumen, tiposReglaVenta)}${porcentajeEquivalente !== null ? ` (${porcentajeEquivalente.toLocaleString('es-CO', { maximumFractionDigits: 2 })}% del precio)` : ''}${detalleDescuento}`
                                    : 'Indique el valor para aplicar esta regla en el carrito'}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="min-w-0 space-y-2">
                  <Label htmlFor="imagenProducto">
                    Imágenes del producto
                    {' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      (máx. {MAX_PRODUCT_IMAGES}
                      {totalVideosCount(current.media) > 0 || pendingVideosCount > 0 ? ', 1 video' : ''}
                      )
                    </span>
                  </Label>
                  <div className="flex flex-col gap-3">
                    <ProductoImagenesGaleria>
                      {activeExistingImages(current.media).map((item) => {
                        const id = mediaRowId(item);
                        return (
                          <div key={id} className="relative">
                            <ImagenDinamica
                              src={mediaSrc(item.url)}
                              alt={current.nombre || 'Producto'}
                              className="h-24 w-full rounded-md border object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.onerror = null;
                                target.src = PLACEHOLDER;
                              }}
                            />
                            {dialogType !== 'view' && (
                              <Button
                                type="button"
                                size="icon"
                                variant="destructive"
                                className="absolute right-1 top-1 h-6 w-6"
                                onClick={() => markMediaForRemoval(id)}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        );
                      })}
                      {pendingMedia.filter((item) => item.kind === 'image').map((item) => (
                        <div key={item.id} className="relative">
                          <ImagenDinamica
                            src={item.previewUrl}
                            alt="Nueva imagen"
                            className="h-24 w-full rounded-md border object-cover"
                          />
                          {dialogType !== 'view' && (
                            <Button
                              type="button"
                              size="icon"
                              variant="destructive"
                              className="absolute right-1 top-1 h-6 w-6"
                              onClick={() => removePendingMedia(item.id)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </ProductoImagenesGaleria>
                    <div className="space-y-2">
                      <Input
                        id="imagenProducto"
                        value={imagenUrlInputValue(current.imagen)}
                        disabled={dialogType === 'view'}
                        onChange={(e) => {
                          clearMediaSelection();
                          setForm((prev) => ({ ...prev, imagen: e.target.value || PLACEHOLDER }));
                        }}
                        placeholder="URL de imagen principal (opcional)"
                      />
                      {dialogType !== 'view' && (
                        <Input
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/quicktime"
                          multiple
                          disabled={remainingImageSlots(current.media) <= 0 && totalVideosCount(current.media) >= 1}
                          onChange={(e) => {
                            void onProductMediaFilesChange(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      )}
                      <p className="text-xs text-muted-foreground">
                        {totalImagesCount(current.media)}
                        /
                        {MAX_PRODUCT_IMAGES}
                        {' '}
                        imágenes
                        {pendingMedia.length > 0 ? ' · se suben al guardar' : ''}
                      </p>
                      {activeExistingVideos(current.media).map((item) => {
                        const id = mediaRowId(item);
                        return (
                          <div key={id} className="space-y-1">
                            <video src={mediaSrc(item.url)} controls className="max-h-32 w-full rounded border" />
                            {dialogType !== 'view' && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => markMediaForRemoval(id)}
                              >
                                Quitar video
                              </Button>
                            )}
                          </div>
                        );
                      })}
                      {pendingMedia.filter((item) => item.kind === 'video').map((item) => (
                        <div key={item.id} className="space-y-1">
                          <video src={item.previewUrl} controls className="max-h-32 w-full rounded border" />
                          {dialogType !== 'view' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => removePendingMedia(item.id)}
                            >
                              Quitar video pendiente
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                </section>

                {/* Columna 4: opciones y descripción */}
                <section className="flex w-full flex-col gap-4 md:min-w-[220px] md:flex-1">
                <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <div>
                    <Label htmlFor="manejaVentas">Maneja ventas</Label>
                    <p className="text-xs text-muted-foreground">Crea la relacion del producto para el flujo de ventas.</p>
                  </div>
                  <Switch
                    id="manejaVentas"
                    checked={current.manejaVentas}
                    disabled={dialogType === 'view'}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, manejaVentas: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <div>
                    <Label htmlFor="afectaInventario">Afecta inventario</Label>
                    <p className="text-xs text-muted-foreground">Descuenta Kardex solo si el tipo de producto también afecta inventario.</p>
                  </div>
                  <Switch
                    id="afectaInventario"
                    checked={current.afectaInventario}
                    disabled={dialogType === 'view'}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, afectaInventario: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <div className="flex items-start gap-2">
                    <Star className="mt-0.5 h-4 w-4 text-primary" />
                    <div>
                      <Label htmlFor="destacado">Destacado</Label>
                      <p className="text-xs text-muted-foreground">Muestra este producto en Productos Destacados del home.</p>
                    </div>
                  </div>
                  <Switch
                    id="destacado"
                    checked={current.destacado}
                    disabled={dialogType === 'view'}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, destacado: checked }))}
                  />
                </div>
                <div className="flex min-h-0 flex-1 flex-col space-y-2">
                  <Label htmlFor="descripcion">Descripción</Label>
                  <Textarea
                    id="descripcion"
                    value={current.descripcion}
                    disabled={dialogType === 'view'}
                    rows={8}
                    maxLength={limitesCatalogo.descripcionMax}
                    className="min-h-[140px] flex-1 resize-y"
                    onChange={(e) => setForm((prev) => ({ ...prev, descripcion: e.target.value }))}
                  />
                  {dialogType !== 'view' ? (
                    <p className="text-xs text-muted-foreground">
                      {(current.descripcion || '').length}/{limitesCatalogo.descripcionMax} caracteres
                    </p>
                  ) : null}
                </div>
                </section>
              </div>
            </div>
          ) : null}

          <DialogFooter className="shrink-0 border-t px-6 py-4">
            <Button variant="outline" onClick={closeDialog}>{dialogType === 'delete' ? 'Cancelar' : 'Cerrar'}</Button>
            {dialogType === 'add' || dialogType === 'edit' ? (
              <Button onClick={() => { void onSave(); }} disabled={saving}>
                {saving ? 'Guardando...' : dialogType === 'add' ? 'Agregar Producto' : 'Guardar Cambios'}
              </Button>
            ) : dialogType === 'delete' ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button variant="destructive" onClick={onEliminar}>
                  Eliminar
                </Button>
                <Button variant="outline" onClick={onDelete}>
                  Sí, desactivar
                </Button>
              </div>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

      <Dialog open={openCategoriesListDialog} onOpenChange={setOpenCategoriesListDialog}>
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(1000px,calc(100vw-3rem))]">
          <DialogHeader>
            <DialogTitle>Categorias creadas</DialogTitle>
            <DialogDescription>
              Consulta, edita o elimina las categorías del catálogo de productos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar categoria o descripcion..."
                value={categoryQuery}
                onChange={(e) => setCategoryQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="max-h-[60vh] overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead>Categoría padre y subcategorías</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Descripcion</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCategorias.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        No hay categorias para mostrar.
                      </TableCell>
                    </TableRow>
                  ) : filteredCategorias.map((categoria) => (
                    <TableRow key={backendId(categoria)}>
                      <TableCell>
                        <p className="font-medium">{categoria.nombre}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {categorias
                            .filter((item) => {
                              const padre = typeof item.padre === 'object' && item.padre !== null
                                ? backendId(item.padre)
                                : String(item.padre || '');
                              return padre === backendId(categoria);
                            })
                            .map((item) => (
                              <Badge key={backendId(item)} variant="outline" className="gap-1 pr-1">
                                {item.nombre}
                                <button
                                  type="button"
                                  title="Editar subcategoría"
                                  aria-label={`Editar ${item.nombre}`}
                                  onClick={() => abrirEditarCategoria(item)}
                                  className="rounded-full p-0.5 hover:bg-muted"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Tamaño de la imagen de la subcategoría"
                                  aria-label={`Tamaño de la imagen de ${item.nombre}`}
                                  onClick={() => abrirImagenCategoria(item)}
                                  className="rounded-full p-0.5 hover:bg-muted"
                                >
                                  <Ruler className={`h-3 w-3 ${item.imagenCard ? 'text-primary' : ''}`} />
                                </button>
                              </Badge>
                            ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={categoria.estado ? 'secondary' : 'outline'}>
                          {categoria.estado ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">
                        {categoria.descripcion || 'Sin descripcion'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            title="Crear subcategoría"
                            onClick={() => abrirCrearSubcategoria(categoria)}
                          >
                            <Plus className="mr-1 h-4 w-4" />
                            Subcategoría
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title={categoria.imagenCard ? 'Tamaño de imagen (personalizado)' : 'Tamaño de la imagen de la categoría'}
                            onClick={() => abrirImagenCategoria(categoria)}
                          >
                            <Ruler className={`h-4 w-4 ${categoria.imagenCard ? 'text-primary' : ''}`} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Editar categoría"
                            onClick={() => abrirEditarCategoria(categoria)}
                            disabled={categoriaEliminandoId === backendId(categoria)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            title="Eliminar categoría"
                            onClick={() => void eliminarCategoria(categoria)}
                            disabled={categoriaEliminandoId === backendId(categoria)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenCategoriesListDialog(false)}>Cerrar</Button>
            <Button onClick={abrirCrearCategoriaPadre}>Crear categoría padre</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(categoriaEdit)} onOpenChange={(open) => { if (!open) setCategoriaEdit(null); }}>
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(512px,calc(100vw-3rem))]">
          <DialogHeader>
            <DialogTitle>Parametrizar Categoría</DialogTitle>
            <DialogDescription>
              Actualiza nombre, descripción, estado o la imagen/video de la categoría.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="categoria-edit-nombre">Nombre</Label>
              <Input
                id="categoria-edit-nombre"
                value={categoriaEditForm.nombre}
                onChange={(e) => setCategoriaEditForm((prev) => ({ ...prev, nombre: e.target.value }))}
                disabled={categoriaEditSaving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoria-edit-descripcion">Descripción</Label>
              <Input
                id="categoria-edit-descripcion"
                value={categoriaEditForm.descripcion}
                onChange={(e) => setCategoriaEditForm((prev) => ({ ...prev, descripcion: e.target.value }))}
                disabled={categoriaEditSaving}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={categoriaEditForm.estado}
                onCheckedChange={(checked) => setCategoriaEditForm((prev) => ({ ...prev, estado: checked }))}
                disabled={categoriaEditSaving}
                aria-label="Estado de la categoría"
              />
              <span className="text-sm text-muted-foreground">
                {categoriaEditForm.estado ? 'Activa en catálogo' : 'Inactiva (oculta en selects y matriz de reglas)'}
              </span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoria-edit-media">Imagen o video (máx. 10 s)</Label>
              <VistaPreviaMedia label="Media de la categoria">
                {(categoriaEditMediaFile || categoriaEdit?.media?.url) ? <ArchivoVistaPrevia file={categoriaEditMediaFile} url={categoriaEdit?.media?.url} /> : null}
              </VistaPreviaMedia>
              <Input
                id="categoria-edit-media"
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onChange={(e) => { void onCategoriaEditMediaFileChange(e.target.files?.[0]); }}
                disabled={categoriaEditSaving}
              />
              {categoriaEditMediaFile && (
                <p className="text-xs text-muted-foreground">
                  {categoriaEditMediaFile.name}
                  {typeof categoriaEditMediaDuration === 'number'
                    ? ` | ${categoriaEditMediaDuration.toFixed(1)} seg`
                    : ''}
                  {' — reemplazará la media actual al guardar.'}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoriaEdit(null)} disabled={categoriaEditSaving}>
              Cancelar
            </Button>
            <Button onClick={() => void guardarCategoriaEdit()} disabled={categoriaEditSaving}>
              {categoriaEditSaving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Pencil className="mr-2 h-4 w-4" />}
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openCategoryDialog} onOpenChange={(open) => (open ? setOpenCategoryDialog(true) : closeCategoryDialog())}>
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(512px,calc(100vw-3rem))]">
          <DialogHeader>
            <DialogTitle>
              {categoryCreateMode === 'subcategory'
                ? 'Crear Subcategoría'
                : categoriaPadreSeleccionadaId === '__new__'
                  ? 'Crear Categoría Padre'
                  : 'Parametrizar Subcategorías'}
            </DialogTitle>
            <DialogDescription>
              {categoryCreateMode === 'subcategory'
                ? 'Registra una subcategoría relacionada con la categoría padre seleccionada.'
                : categoriaPadreSeleccionadaId === '__new__'
                  ? 'Registra una nueva categoría padre del catálogo.'
                  : 'Agrega subcategorías a una categoría padre existente.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {categoryCreateMode === 'parent' && (
              <div className="space-y-2">
                <Label htmlFor="categoria-padre-dinamica">Categoría padre</Label>
                <select
                  id="categoria-padre-dinamica"
                  value={categoriaPadreSeleccionadaId}
                  onChange={(e) => {
                    const value = e.target.value;
                    setCategoriaPadreSeleccionadaId(value);
                    setCategoryForm((prev) => ({
                      ...prev,
                      nombre: value === '__new__' ? prev.nombre : '',
                      descripcion: value === '__new__' ? prev.descripcion : '',
                      padre: null,
                    }));
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="__new__">+ Crear nueva categoría padre</option>
                  {categorias
                    .filter((categoria) => (
                      Number(categoria.nivel || 1) === 1
                      && categoria.estado !== false
                    ))
                    .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')))
                    .map((categoria) => (
                      <option key={backendId(categoria)} value={backendId(categoria)}>
                        {categoria.nombre}
                      </option>
                    ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Selecciona un padre existente para agregarle subcategorías o crea uno nuevo.
                </p>
              </div>
            )}

            {(categoryCreateMode !== 'parent' || categoriaPadreSeleccionadaId === '__new__') && (
            <>
            <div className="space-y-2">
              <Label htmlFor="categoria-nombre">Nombre</Label>
              <Input
                id="categoria-nombre"
                value={categoryForm.nombre || ''}
                onChange={(e) => setCategoryForm((prev) => ({ ...prev, nombre: e.target.value }))}
                placeholder="Ej: LABIALES"
              />
            </div>

            {categoryCreateMode === 'subcategory' && (
            <div className="space-y-2">
              <Label htmlFor="categoria-padre">Categoría padre seleccionada</Label>
              <select
                id="categoria-padre"
                value={categoryForm.padre || ''}
                onChange={(e) => setCategoryForm((prev) => ({ ...prev, padre: e.target.value || null }))}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {categorias
                  .filter(esCategoriaPadre)
                  .map((categoria) => (
                    <option key={backendId(categoria)} value={backendId(categoria)}>
                      {categoria.nombre}
                    </option>
                  ))}
              </select>
              <p className="text-xs text-muted-foreground">
                La relación se guardará mediante el identificador de esta categoría padre.
              </p>
            </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="categoria-descripcion">Descripción</Label>
              <Textarea
                id="categoria-descripcion"
                value={categoryForm.descripcion || ''}
                onChange={(e) => setCategoryForm((prev) => ({ ...prev, descripcion: e.target.value }))}
                rows={3}
                placeholder="Descripción opcional de la categoría"
              />
            </div>
            </>
            )}

            {categoryCreateMode === 'parent' && (
              <div className="space-y-3 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>Subcategorías</Label>
                    <p className="text-xs text-muted-foreground">
                      Parametriza las subcategorías que quedarán relacionadas con este padre.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSubcategoriasDraft((prev) => [
                      ...prev,
                      { nombre: '', descripcion: '', mediaFile: null },
                    ])}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Agregar
                  </Button>
                </div>

                {subcategoriasDraft.length === 0 ? (
                  <p className="rounded-md bg-muted/30 p-3 text-xs text-muted-foreground">
                    Puedes crear el padre sin subcategorías o agregar una o varias ahora.
                  </p>
                ) : (
                  <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
                    {subcategoriasDraft.map((subcategoria, index) => (
                      <div key={index} className="space-y-2 rounded-md border bg-muted/20 p-3">
                        <div className="flex items-center gap-2">
                          <Input
                            value={subcategoria.nombre}
                            placeholder={`Nombre de subcategoría ${index + 1}`}
                            onChange={(e) => setSubcategoriasDraft((prev) => prev.map(
                              (item, itemIndex) => itemIndex === index
                                ? { ...item, nombre: e.target.value }
                                : item,
                            ))}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="shrink-0 text-destructive"
                            onClick={() => setSubcategoriasDraft((prev) => (
                              prev.filter((_, itemIndex) => itemIndex !== index)
                            ))}
                            aria-label={`Eliminar subcategoría ${index + 1}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <Textarea
                          value={subcategoria.descripcion}
                          placeholder="Descripción opcional de la subcategoría"
                          rows={2}
                          onChange={(e) => setSubcategoriasDraft((prev) => prev.map(
                            (item, itemIndex) => itemIndex === index
                              ? { ...item, descripcion: e.target.value }
                            : item,
                          ))}
                        />
                        <div className="space-y-1">
                          <Label htmlFor={`subcategoria-media-${index}`} className="text-xs">
                            Imagen o video de la subcategoría
                          </Label>
                          <Input
                            id={`subcategoria-media-${index}`}
                            type="file"
                            accept="image/*,video/mp4,video/webm,video/quicktime"
                            onChange={(e) => onMediaSubcategoriaChange(index, e)}
                          />
                          <VistaPreviaMedia label="Media de subcategoria" height={128}>
                            {subcategoria.mediaFile ? <ArchivoVistaPrevia file={subcategoria.mediaFile} /> : null}
                          </VistaPreviaMedia>
                          {subcategoria.mediaFile && (
                            <p className="text-xs text-muted-foreground">
                              {subcategoria.mediaFile.name}
                              {typeof subcategoria.mediaDuration === 'number'
                                ? ` | ${subcategoria.mediaDuration.toFixed(1)} seg`
                                : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(categoryCreateMode === 'subcategory' || categoriaPadreSeleccionadaId === '__new__') && (
            <div className="space-y-2">
              <Label htmlFor="categoria-media">
                {categoryCreateMode === 'subcategory'
                  ? 'Imagen o video de la subcategoría (máx. 10 s)'
                  : 'Imagen o video de la categoría padre (máx. 10 s)'}
              </Label>
              <Input
                id="categoria-media"
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onChange={(e) => { void onCategoryMediaFileChange(e.target.files?.[0]); }}
              />
              <VistaPreviaMedia label="Media seleccionada">
                {categoryMediaFile ? <ArchivoVistaPrevia file={categoryMediaFile} /> : null}
              </VistaPreviaMedia>
              {categoryMediaFile && (
                <p className="text-xs text-muted-foreground">
                  {categoryMediaFile.name}
                  {typeof categoryMediaDuration === 'number'
                    ? ` | ${categoryMediaDuration.toFixed(1)} seg`
                    : ''}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Se muestra en la tarjeta del home. JPG, PNG, WEBP, GIF o MP4/WEBM/MOV.
              </p>
            </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeCategoryDialog}>Cancelar</Button>
            <Button onClick={() => { void onCreateCategory(); }} disabled={categorySaving}>
              {categorySaving
                ? 'Guardando...'
                : categoryCreateMode === 'subcategory'
                  ? 'Crear Subcategoría'
                  : categoriaPadreSeleccionadaId === '__new__'
                    ? 'Crear Categoría Padre'
                    : 'Guardar Subcategorías'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
              <Button id="btn-cancelar-edicion-tipo-producto" variant="outline" onClick={() => {
                setTipoEditandoId(null);
                setTypeForm({ nombre: '', codigo: '', descripcion: '' });
              }}>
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

      <ReglasVentasModal
        open={openReglasVentasModal}
        onOpenChange={setOpenReglasVentasModal}
        onChanged={() => {
          setTiposReglaVentaRefreshKey((k) => k + 1);
          void loadData();
        }}
      />

      <ConfigCatalogoProductosModal
        open={openCatalogoConfigModal}
        onOpenChange={setOpenCatalogoConfigModal}
        onSaved={() => { void reloadLimitesCatalogo(); }}
      />

      <VentaWompiSecuenciaModal
        open={openVentaWompiSecuenciaModal}
        onOpenChange={setOpenVentaWompiSecuenciaModal}
      />

      <AlcanceReglasProductosModal
        open={openAlcanceReglasModal}
        onOpenChange={setOpenAlcanceReglasModal}
        onSaved={() => { void loadData(); }}
      />

      <ReglasContablesModal
        open={openReglasContablesModal}
        onOpenChange={setOpenReglasContablesModal}
        onReglasActualizadas={() => { void loadData(); }}
      />
    </div>
  );
}

