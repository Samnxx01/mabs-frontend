import type { useGestionProductosPantalla } from '@/app/hooks/productos/useGestionProductosVista';
import ImagenDinamica from "@/app/presentation/components/common/ImagenDinamica";
import ProductoImagenesGaleria from "@/app/presentation/pages/admin/components/ProductoImagenesGaleria";
import ProductoEstadosVentaPanel from './ProductoEstadosVentaPanel';
import { GobernanzaModuloSearchableSelect } from "@/app/presentation/pages/admin/gobernanza/GobernanzaModuloSearchableSelect";
import { backendId,mediaSrc,monedaCopId,PLACEHOLDER } from "@/app/services/admin/gestionProductosDatosService";
import { vistaReglaVenta } from "@/app/services/admin/gestionProductosVistaService";
import EstadoReglaVentaBadges from "@/app/presentation/pages/admin/components/EstadoReglaVentaBadges";
import { esCategoriaPadre,esSubcategoriaDe } from "@/app/services/productosService";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CircleHelp,DollarSign,Star,X } from "lucide-react";
const mediaRowId = (item: { iud?: string; _id?: string; url?: string }): string =>
  String(item.iud || item._id || item.url || '');

/** Presenta el dialogo del dominio usando el mismo estado/acciones de la pantalla; no vuelve a cargar datos. */
export function ProductoEdicionDialog({ modelo }: { modelo: ReturnType<typeof useGestionProductosPantalla> }) {
  const { vista, saving, dialogType, openDialog, setOpenDialog, setOpenProductHelpDialog, setOpenTypeDialog, categorias, tiposProducto, unidadesMedida, reglasContables, reglasVentas, limitesCatalogo, MAX_PRODUCT_IMAGES, tiposReglaVenta, selected, form, setForm, pendingMedia, clearMediaSelection, activeExistingImages, activeExistingVideos, pendingVideosCount, totalImagesCount, totalVideosCount, remainingImageSlots, markMediaForRemoval, removePendingMedia, imagenUrlInputValue, obtenerStockKardexSku, productosConSku, precioMinimoCatalogo, monedasCatalogoActivas, detalleUnidadMedida, syncColoresPermitidos, closeDialog, abrirCrearCategoriaPadre, onSelectProductSku, onProductMediaFilesChange, onCantidadColoresChange, onColorPermitidoChange, onReglaContableChange, onReglaVentaChange, onReglaVentaValorChange, onSave, onEliminar, onDelete, current } = modelo;
  return <><Dialog open={openDialog} onOpenChange={(open) => (open ? setOpenDialog(true) : closeDialog())}>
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
                      onChange={(e) => vista.onCategoriaForm(e.target.value)}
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
                      onChange={(e) => vista.onSubcategoriaForm(e.target.value)}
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
                      value={vista.monedaSeleccionada()}
                      onChange={(e) => vista.onMonedaForm(e.target.value)}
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
                        const fila = vistaReglaVenta(regla, current, tiposReglaVenta);
                        const { codigo, checked, permiteValor } = fila;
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
                                <EstadoReglaVentaBadges regla={regla} tipos={tiposReglaVenta} className="mt-1" />
                              </span>
                            </label>
                            {checked && permiteValor ? (
                              <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
                                <Label htmlFor={`regla-venta-valor-${codigo}`} className="shrink-0 text-xs text-muted-foreground">
                                  {fila.etiqueta()}
                                </Label>
                                <Input
                                  id={`regla-venta-valor-${codigo}`}
                                  type="number"
                                  min={fila.min}
                                  max={fila.max}
                                  step={fila.step}
                                  className="h-8 w-28 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" onWheel={(e) => e.currentTarget.blur()}
                                  value={fila.valorTexto}
                                  placeholder={fila.placeholder()}
                                  disabled={dialogType === 'view'}
                                  onChange={(e) => onReglaVentaValorChange(codigo, e.target.value)}
                                />
                                <span className="text-xs text-muted-foreground">
                                  {fila.resumen()}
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
                  {current?.id && <ProductoEstadosVentaPanel productoId={current.id} soloLectura={dialogType === 'view'} onActualizado={modelo.refrescarEstadosVenta} />}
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
                      {/* Las URLs guardadas sin documento media tambien tienen vista previa. No reintroducir archivos marcados para borrar. */}
                      {!current.media?.some((item) => item.tipo === 'image') && pendingMedia.every((item) => item.kind !== 'image') && imagenUrlInputValue(current.imagen) && (
                        <ImagenDinamica
                          src={mediaSrc(current.imagen)}
                          alt={current.nombre || 'Producto'}
                          className="h-24 w-full rounded-md border object-cover"
                        />
                      )}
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
                        {totalImagesCount(current.media) + (!current.media?.some((item) => item.tipo === 'image') && pendingMedia.every((item) => item.kind !== 'image') && imagenUrlInputValue(current.imagen) ? 1 : 0)}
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
      </Dialog></>;
}
