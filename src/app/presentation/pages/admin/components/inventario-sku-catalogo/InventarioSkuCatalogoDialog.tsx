import { AlertTriangle, Barcode, Download, Info, Package, Pencil, Printer, RefreshCw, RotateCcw, Search, Trash2, Upload, Wand2, Zap } from 'lucide-react';
import { BarcodePreview, getProductoId, imprimirMultiplesCodigosBarras } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GovernedButton, INVENTORY_SKU_ACTION_IDS } from '@/app/presentation/actions';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TIPO_TODOS, MONEY } from '../hooks/inventarioSkuCatalogoModalTipos';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';
import type { InventarioSkuCatalogoModalProps } from '@/app/presentation/pages/admin/components/hooks/inventarioSkuCatalogoModalTipos';

type Props = Pick<InventarioSkuCatalogoModalEstado, 'idsInactivos' | 'productos' | 'isScanRef' | 'importInputRef' | 'filtroInputRef' | 'refocarInputFiltro' | 'asignarTipoSeleccionados' | 'handleFiltroChange' | 'handleExportar' | 'handleImportarArchivo' | 'tiposDisponibles' | 'productosFiltrados' | 'toggleSeleccion' | 'todosSeleccionados' | 'toggleTodos' | 'productosSeleccionados' | 'tieneCodigoRegistrado' | 'productosSeleccionadosSinCodigo' | 'productosSeleccionadosConCodigo' | 'handleAbrirPreview' | 'aplicarUnico' | 'labelSeleccionados' | 'filtro' | 'setFiltro' | 'tipoFiltro' | 'setTipoFiltro' | 'estadoFiltro' | 'setEstadoFiltro' | 'scannerActivo' | 'setScannerActivo' | 'setBarcodePreview' | 'seleccionados' | 'setSeleccionados' | 'tiposProducto' | 'tipoAsignar' | 'setTipoAsignar' | 'asignandoTipo' | 'exportando' | 'importando' | 'refrescando' | 'setRefrescando' | 'generandoCodigos' | 'resultadoImport' | 'setResultadoImport' | 'errorImport' | 'setConfirmEliminar' | 'setConfirmReactivar' | 'setConfirmEliminarCodigo'> & Pick<InventarioSkuCatalogoModalProps, 'open' | 'onOpenChange' | 'onSelectSku' | 'onEditSku' | 'onDesactivarSku' | 'onReactivarSku' | 'onGenerarCodigoBarras' | 'onRefresh' | 'onExportarExcel' | 'onImportarExcel' | 'onGenerarCodigosMasivo' | 'onEliminarCodigoBarras'> & Required<Pick<InventarioSkuCatalogoModalProps, 'saving' | 'puedeGestionarSku'>>;

/** Sección de catálogo SKU de inventario (InventarioSkuCatalogoDialog); solo pinta con el estado que le entrega `useInventarioSkuCatalogoModal`. */
export function InventarioSkuCatalogoDialog({ idsInactivos, productos, isScanRef, importInputRef, filtroInputRef, refocarInputFiltro, asignarTipoSeleccionados, handleFiltroChange, handleExportar, handleImportarArchivo, tiposDisponibles, productosFiltrados, toggleSeleccion, todosSeleccionados, toggleTodos, productosSeleccionados, tieneCodigoRegistrado, productosSeleccionadosSinCodigo, productosSeleccionadosConCodigo, handleAbrirPreview, aplicarUnico, labelSeleccionados, filtro, setFiltro, tipoFiltro, setTipoFiltro, estadoFiltro, setEstadoFiltro, scannerActivo, setScannerActivo, setBarcodePreview, seleccionados, setSeleccionados, tiposProducto, tipoAsignar, setTipoAsignar, asignandoTipo, exportando, importando, refrescando, setRefrescando, generandoCodigos, resultadoImport, setResultadoImport, errorImport, setConfirmEliminar, setConfirmReactivar, setConfirmEliminarCodigo, open, saving, puedeGestionarSku, onOpenChange, onSelectSku, onEditSku, onDesactivarSku, onReactivarSku, onGenerarCodigoBarras, onRefresh, onExportarExcel, onImportarExcel, onGenerarCodigosMasivo, onEliminarCodigoBarras }: Props) {
  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[92dvh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Visualizador de SKU creados
            </DialogTitle>
            <DialogDescription>
              Escanea un codigo de barras o busca manualmente por SKU, codigo o nombre.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={filtroInputRef}
                  autoFocus
                  value={filtro}
                  onChange={(event) => handleFiltroChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    const query = filtro.trim().toUpperCase();
                    if (isScanRef.current && query) {
                      // Pistola: match exacto por código de barras primero, luego primer resultado
                      const exacto = productosFiltrados.find(
                        (p) => String(p.codigoBarras || '').toUpperCase() === query,
                      );
                      const target = exacto ?? (productosFiltrados.length >= 1 ? productosFiltrados[0] : null);
                      if (target) {
                        onSelectSku(target);
                        setFiltro('');
                        setScannerActivo(false);
                        isScanRef.current = false;
                      }
                      return;
                    }
                    if (productosFiltrados.length !== 1) return;
                    onSelectSku(productosFiltrados[0]);
                    setFiltro('');
                  }}
                  className={`pl-9 ${scannerActivo ? 'pr-32' : 'pr-3'}`}
                  placeholder="Escanea codigo de barras o escribe nombre/SKU"
                />
                {scannerActivo && (
                  <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-full border border-success bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                    <Zap className="h-3 w-3 animate-pulse" />
                    Escaneando...
                  </span>
                )}
              </div>
              <Select
                value={tipoFiltro}
                onValueChange={(value) => {
                  setTipoFiltro(value);
                  setSeleccionados(new Set());
                }}
              >
                <SelectTrigger className="h-9 w-full md:w-44">
                  <SelectValue placeholder="Tipo de producto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TIPO_TODOS}>Todos los tipos</SelectItem>
                  {tiposDisponibles.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={estadoFiltro}
                onValueChange={(value) => {
                  setEstadoFiltro(value as 'ACTIVOS' | 'INACTIVOS' | 'TODOS');
                  setTipoFiltro(TIPO_TODOS);
                  setSeleccionados(new Set());
                }}
              >
                <SelectTrigger className="h-9 w-full md:w-40" aria-label="Filtrar por estado">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVOS">Activos</SelectItem>
                  <SelectItem value="INACTIVOS">Inactivos</SelectItem>
                  <SelectItem value="TODOS">Todos los estados</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="secondary" className="h-9 justify-center rounded-md px-3">
                {productosFiltrados.length} de {productos.length}
              </Badge>
              <div className="flex gap-2">
                {onRefresh && (
                  <GovernedButton
                    actionId={INVENTORY_SKU_ACTION_IDS.REFRESH_CATALOG}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={refrescando}
                    onClick={async () => {
                      setRefrescando(true);
                      try { await onRefresh(); } finally { setRefrescando(false); refocarInputFiltro(); }
                    }}
                    title="Actualizar lista desde la base de datos"
                  >
                    <RefreshCw className={`mr-2 h-4 w-4 ${refrescando ? 'animate-spin' : ''}`} />
                    {refrescando ? 'Actualizando…' : 'Actualizar'}
                  </GovernedButton>
                )}
              </div>
              {(onExportarExcel || onImportarExcel) && (
                <div className="flex gap-2">
                  {onExportarExcel && (
                    <GovernedButton
                      actionId={INVENTORY_SKU_ACTION_IDS.EXPORT_CATALOG}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={exportando}
                      onClick={() => void handleExportar()}
                      title={seleccionados.size > 0
                        ? `Exportar ${seleccionados.size} producto(s) seleccionado(s)`
                        : tipoFiltro !== TIPO_TODOS
                          ? `Descargar plantilla para el tipo ${tipoFiltro}` 
                          : 'Descargar plantilla de importacion'}
                    >
                      <Download className="mr-2 h-4 w-4" />
  {exportando
                        ? 'Exportando...'
                        : seleccionados.size > 0
                          ? `Exportar (${seleccionados.size})`
                          : 'Descargar plantilla'}
                    </GovernedButton>
                  )}
                  {onImportarExcel && (
                    <>
                      <input
                        ref={importInputRef}
                        type="file"
                        accept=".xlsx,.json,application/json"
                        className="hidden"
                        onChange={(e) => void handleImportarArchivo(e)}
                      />
                      <GovernedButton
                        actionId={INVENTORY_SKU_ACTION_IDS.IMPORT_CATALOG}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={importando}
                        onClick={() => importInputRef.current?.click()}
                        title="Importar productos desde Excel o JSON"
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        {importando ? 'Importando…' : 'Importar'}
                      </GovernedButton>
                    </>
                  )}
                </div>
              )}
            </div>

            {resultadoImport && (
              <div className={`rounded-md border px-4 py-3 text-sm text-foreground ${resultadoImport.errores.length > 0 ? 'border-warning/30 bg-warning/10' : 'border-success/30 bg-success/10'}`} role="status">
                <p className="font-semibold">
                  {resultadoImport.errores.length > 0
                    ? `Importación parcial: ${resultadoImport.insertados} de ${resultadoImport.total} registros importados`
                    : `Importación completada: ${resultadoImport.insertados} de ${resultadoImport.total} registros importados`}
                </p>
                {resultadoImport.errores.length > 0 && (
                  <div className="mt-2 text-xs">
                    <p className="font-medium">
                      Cola de revisión: {resultadoImport.errores.length} registro(s) pendientes de decisión.
                    </p>
                    <p>Corrige las filas en el archivo y vuelve a importarlo, o descarta esta cola.</p>
                    <ul className="mt-2 max-h-32 list-disc overflow-y-auto pl-4">
                      {resultadoImport.errores.map((e) => (
                        <li key={`${e.fila}-${e.error}`}>Fila {e.fila}: {e.error}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={importando}
                        onClick={() => importInputRef.current?.click()}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Volver a importar corregido
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={importando}
                        onClick={() => setResultadoImport(null)}
                      >
                        Descartar pendientes
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {errorImport && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                <p className="font-semibold">No se pudo importar el archivo</p>
                <p className="mt-1 text-xs">{errorImport}</p>
                <p className="mt-1 text-xs">Verifica el formato y las columnas del archivo. Si los datos son correctos, informa este mensaje al soporte técnico.</p>
              </div>
            )}

            <div className="max-h-[52vh] overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={todosSeleccionados}
                        onCheckedChange={toggleTodos}
                        aria-label="Seleccionar todos"
                      />
                    </TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Codigo de barras</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Unidad</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead className="text-right">Accion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productosFiltrados.map((producto) => {
                    const id = getProductoId(producto) || producto.sku || producto.nombre || '';
                    const checked = seleccionados.has(id);
                    return (
                      <TableRow
                        key={id}
                        data-state={checked ? 'selected' : undefined}
                        className={checked ? 'bg-primary/5' : undefined}
                      >
                        <TableCell>
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleSeleccion(id)}
                            aria-label={`Seleccionar ${producto.sku || producto.nombre}`}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">{producto.sku || '-'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Barcode className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <div className="space-y-2">
                              {tieneCodigoRegistrado(producto) ? (
                                <button
                                  type="button"
                                  className="rounded border border-transparent p-1 text-left transition hover:border-primary/40 hover:bg-background/70"
                                  title="Ver e imprimir codigo"
                                  onClick={() => setBarcodePreview(producto)}
                                >
                                  <BarcodePreview codigo={producto.codigoBarras} formato={producto.formatoCodigoBarras} />
                                </button>
                              ) : (
                                <BarcodePreview codigo={undefined} formato={undefined} />
                              )}
                              {!tieneCodigoRegistrado(producto) && puedeGestionarSku && (
                                <GovernedButton
                                  actionId={INVENTORY_SKU_ACTION_IDS.GENERATE_BARCODE}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={saving}
                                  onClick={() => void onGenerarCodigoBarras(producto)}
                                >
                                  Generar codigo
                                </GovernedButton>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium">
                              {producto.nombre}
                              {idsInactivos.has(getProductoId(producto)) ? (
                                <Badge variant="outline" className="ml-2 align-middle text-[10px] text-destructive">Inactivo</Badge>
                              ) : null}
                            </p>
                            <p className="line-clamp-1 text-xs text-muted-foreground">{producto.descripcion || producto.descripcionCorta || 'Sin descripcion'}</p>
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline">{producto.tipo || '-'}</Badge></TableCell>
                        <TableCell><Badge variant="outline">{producto.unidadMedida || 'UNIDAD'}</Badge></TableCell>
                        <TableCell>{MONEY.format(Number(producto.precio || 0))}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <GovernedButton
                              actionId={INVENTORY_SKU_ACTION_IDS.VIEW_DETAILS}
                              type="button"
                              variant="outline"
                              size="icon"
                              title="Detalles del SKU"
                              onClick={() => setBarcodePreview(producto)}
                            >
                              <Info className="h-4 w-4" />
                            </GovernedButton>
                            {puedeGestionarSku && (
                              <>
                                {idsInactivos.has(getProductoId(producto)) ? (
                                  onReactivarSku && (
                                    <GovernedButton
                                      actionId={INVENTORY_SKU_ACTION_IDS.DEACTIVATE}
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      disabled={saving}
                                      title="Reactivar SKU"
                                      onClick={() => setConfirmReactivar(producto)}
                                    >
                                      <RotateCcw className="h-4 w-4" />
                                    </GovernedButton>
                                  )
                                ) : (
                                  <GovernedButton
                                    actionId={INVENTORY_SKU_ACTION_IDS.DEACTIVATE}
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    disabled={saving}
                                    title="Desactivar SKU"
                                    onClick={() => void onDesactivarSku(producto)}
                                  >
                                    <AlertTriangle className="h-4 w-4" />
                                  </GovernedButton>
                                )}
                                <GovernedButton
                                  actionId={INVENTORY_SKU_ACTION_IDS.DELETE}
                                  type="button"
                                  variant="destructive"
                                  size="icon"
                                  disabled={saving}
                                  title="Eliminar SKU"
                                  onClick={() => setConfirmEliminar([producto])}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </GovernedButton>
                                {onEditSku && (
                                  <GovernedButton
                                    actionId={INVENTORY_SKU_ACTION_IDS.EDIT}
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    disabled={saving}
                                    title="Editar SKU"
                                    onClick={() => onEditSku(producto)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </GovernedButton>
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {productosFiltrados.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                        No se encontraron SKU con ese filtro.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {seleccionados.size > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/5 px-4 py-2">
                <span className="min-w-0 truncate text-sm font-medium" title={labelSeleccionados}>
                  {labelSeleccionados}
                  {productosSeleccionadosSinCodigo.length > 0 && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({productosSeleccionadosSinCodigo.length} sin codigo)
                    </span>
                  )}
                </span>
                <div className="flex shrink-0 gap-2">
                  {seleccionados.size === 1 && (
                    <Button type="button" size="sm" onClick={aplicarUnico}>
                      Seleccionar
                    </Button>
                  )}
                  {onGenerarCodigosMasivo && productosSeleccionadosSinCodigo.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={generandoCodigos || saving}
                      onClick={handleAbrirPreview}
                    >
                      <Wand2 className="mr-2 h-4 w-4" />
                      {generandoCodigos
                        ? 'Generando…'
                        : `Generar ${productosSeleccionadosSinCodigo.length === 1 ? 'codigo' : `${productosSeleccionadosSinCodigo.length} codigos`}`}
                    </Button>
                  )}
                  {onEliminarCodigoBarras && productosSeleccionadosConCodigo.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      className="border-destructive/50 text-destructive hover:bg-destructive/10"
                      onClick={() => setConfirmEliminarCodigo(productosSeleccionadosConCodigo)}
                    >
                      <Barcode className="mr-2 h-4 w-4" />
                      {productosSeleccionadosConCodigo.length === 1
                        ? 'Eliminar codigo'
                        : `Eliminar ${productosSeleccionadosConCodigo.length} codigos`}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => imprimirMultiplesCodigosBarras(productosSeleccionados)}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Imprimir {seleccionados.size} {seleccionados.size === 1 ? 'etiqueta' : 'etiquetas'}
                  </Button>
                  {puedeGestionarSku && (
                    <div className="flex items-center gap-2">
                      <Select value={tipoAsignar} onValueChange={setTipoAsignar} disabled={asignandoTipo || saving}>
                        <SelectTrigger className="h-8 w-44 text-sm" aria-label="Tipo de producto a asignar">
                          <SelectValue placeholder="Tipo de producto" />
                        </SelectTrigger>
                        <SelectContent>
                          {tiposProducto.map((t) => (
                            <SelectItem key={t.codigo} value={t.codigo}>{t.nombre || t.codigo}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!tipoAsignar || asignandoTipo || saving}
                        onClick={() => void asignarTipoSeleccionados()}
                      >
                        {asignandoTipo
                          ? 'Asignando…'
                          : `Asignar tipo${seleccionados.size > 1 ? ` (${seleccionados.size})` : ''}`}
                      </Button>
                    </div>
                  )}
                  {puedeGestionarSku && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={saving}
                      onClick={() => setConfirmEliminar(productosSeleccionados)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar {seleccionados.size > 1 ? `(${seleccionados.size})` : ''}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
  );
}
