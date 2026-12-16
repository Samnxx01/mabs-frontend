import TiemposWompiModal from '@/app/presentation/components/pagos/TiemposWompiModal';
import { useGestionProductosPantalla } from '@/app/hooks/productos/useGestionProductosVista';
import Precarga from '@/app/presentation/components/common/Precarga';
import { GovernedButton, PRODUCT_ACTION_IDS } from "@/app/presentation/actions";
import AuditoriaCrudButton from "@/app/presentation/components/auditoria/AuditoriaCrudButton";
import ImagenDinamica from "@/app/presentation/components/common/ImagenDinamica";
import ModuleHelpButton from "@/app/presentation/components/common/ModuleHelpButton";
import { ConfigCatalogoProductosTrigger } from "@/app/presentation/pages/admin/components/ConfigCatalogoProductosTrigger";
import { backendId, PLACEHOLDER } from "@/app/services/admin/gestionProductosDatosService";
import { BTN_GHOST_ACCENT } from "@/app/utils/buttonStyles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight, DollarSign, Eye, FolderTree, Hash, Pencil, Plus, Radio, RefreshCw, Ruler, Search, Settings2, Trash2 } from "lucide-react";
const PRODUCTOS_POR_PAGINA_OPCIONES = [10, 25, 50] as const;
export function GestionProductosListado({ modelo }: { modelo: ReturnType<typeof useGestionProductosPantalla> }) {
  const {
    vista,
    realtimeConnected,
    query,
    categoriaFiltro,
    estadoFiltro,
    setPage,
    pageSize,
    loading,
    setOpenCategoriesListDialog,
    setOpenTypeDialog,
    setOpenReglasVentasModal,
    setOpenCatalogoConfigModal,
    setImagenCardTarget,
    setOpenVentaWompiSecuenciaModal,
    setOpenAlcanceReglasModal,
    setOpenReglasContablesModal,
    reencolandoPipelineB,
    seleccionados,
    aplicandoMasivo,
    filtered,
    totalPaginas,
    paginaActual,
    inicioPagina,
    productosPagina,
    obtenerStockKardexSku,
    abrirCrearCategoriaPadre,
    openAdd,
    openEdit,
    openView,
    openDelete,
    onTogglePublished,
    onToggleDestacado,
    onToggleAfectaInventario,
    alternarSeleccion,
    aplicarAfectaInventarioMasivo,
    onSyncCollection,
    reencolarPipelineB
  } = modelo;
  return (<>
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
          <TiemposWompiModal dominio="productos" />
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
  </>);
}
