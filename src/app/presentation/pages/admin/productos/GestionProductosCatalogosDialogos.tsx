import { useGestionProductosPantalla } from '@/app/hooks/productos/useGestionProductosVista';
import { GovernedButton, PRODUCT_ACTION_IDS } from "@/app/presentation/actions";
import ArchivoVistaPrevia from "@/app/presentation/components/common/ArchivoVistaPrevia";
import VistaPreviaMedia from "@/app/presentation/components/common/VistaPreviaMedia";
import { backendId } from "@/app/services/admin/gestionProductosDatosService";
import { hijasDeCategoria } from "@/app/services/admin/gestionProductosVistaService";
import { esCategoriaPadre } from "@/app/services/productosService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Pencil, Plus, RefreshCw, Ruler, Search, Trash2 } from "lucide-react";

export function GestionProductosCatalogosDialogos({ modelo }: { modelo: ReturnType<typeof useGestionProductosPantalla> }) {
  const {
    vista,
    onMediaSubcategoriaChange,
    openCategoriesListDialog,
    setOpenCategoriesListDialog,
    openCategoryDialog,
    setOpenCategoryDialog,
    openTypeDialog,
    setOpenTypeDialog,
    categoryQuery,
    setCategoryQuery,
    categorias,
    tiposProducto,
    categorySaving,
    categoryMediaFile,
    categoryMediaDuration,
    typeSaving,
    tipoEditandoId,
    categoryForm,
    setCategoryForm,
    categoryCreateMode,
    categoriaPadreSeleccionadaId,
    subcategoriasDraft,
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
    filteredCategorias,
    closeCategoryDialog,
    abrirCrearCategoriaPadre,
    abrirImagenCategoria,
    abrirCrearSubcategoria,
    onCategoryMediaFileChange,
    onCategoriaEditMediaFileChange,
    closeTypeDialog,
    onCreateCategory,
    onCreateType,
    editarTipoProducto,
    eliminarTipoProducto
  } = modelo;
  return (<>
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
                          {hijasDeCategoria(categorias, categoria)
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
                  onChange={(e) => vista.onCategoriaPadreDinamica(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="__new__">+ Crear nueva categoría padre</option>
                  {vista.padresActivosOrdenados()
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
                    onClick={vista.onAgregarSubcategoria}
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
                            onChange={(e) => vista.onCambiarSubcategoria(index, 'nombre', e.target.value)}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="shrink-0 text-destructive"
                            onClick={() => vista.onQuitarSubcategoria(index)}
                            aria-label={`Eliminar subcategoría ${index + 1}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <Textarea
                          value={subcategoria.descripcion}
                          placeholder="Descripción opcional de la subcategoría"
                          rows={2}
                          onChange={(e) => vista.onCambiarSubcategoria(index, 'descripcion', e.target.value)}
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
  </>);
}
