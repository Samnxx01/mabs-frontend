import React from 'react';
import { Boxes, ClipboardCheck, Info, LayoutGrid, Loader2, Pencil, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { type MetodoValuacion } from '@/app/services/inventarioService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { type InventarioTabValue } from '../inventario/inventarioModulosCatalog';
import InventarioFormulariosTenantModal from './InventarioFormulariosTenantModal';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { useConfigInventario } from './hooks/useConfigInventario';
import { ConfigInventarioProps } from './hooks/configInventarioTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TARJETA_INVENTARIO, AYUDA_METODO_VALUACION } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

export default function ConfigInventario(props: ConfigInventarioProps): React.ReactElement {
  const { saving, onNavigateTab } = props;
  const {
    puedeEditarMetodoValuacion,
    tenantSuperAdminId,
    esDios,
    recepcionAutomatica,
    tabsCatalogo,
    abrirModalInventario,
    modulosGrid,
    refreshPathsDesdeSeguridad,
    toggleAmbitoReglaImpuesto,
    guardarConfigCompras,
    tarjetasGrid,
    abrirModalEditarTarjeta,
    guardarEditarTarjeta,
    eliminarTarjeta,
    metodoValuacionSeleccionado,
    abrirParametrizarMetodo,
    abrirParametrizarMetodoConSeleccion,
    guardarParametrizacionMetodo,
    ambitosReglaImpuestoLocal,
    ayudaComprasOpen,
    setAyudaComprasOpen,
    modalParametrizacionOpen,
    setModalParametrizacionOpen,
    modalAutorizacionOpen,
    setModalAutorizacionOpen,
    modalFocusTarjeta,
    setModalFocusTarjeta,
    tarjetaBusyId,
    editarTarjetaOpen,
    setEditarTarjetaOpen,
    editarTarjetaSaving,
    editarTarjetaForm,
    setEditarTarjetaForm,
    paramMetodoOpen,
    setParamMetodoOpen,
    paramMetodoDraft,
    setParamMetodoDraft,
    paramMetodoAnioDraft,
    setParamMetodoAnioDraft,
    paramMetodoSaving,
    pathsDesdeSeguridad,
    metodosValuacionOpciones,
    cargandoMetodosValuacion,
    errorMetodosValuacion,
    ambitosCatalogo,
    tarjetasDinamicas,
  } = useConfigInventario(props);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-4 space-y-0 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <Boxes className="h-5 w-5" />
              ConfigInventario
            </CardTitle>
            <CardDescription>
              Centraliza la parametrizacion del modulo de inventario y sus secciones operativas.
            </CardDescription>
          </div>
          <div className="flex w-full flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end xl:w-auto xl:shrink-0">
            <div className="space-y-2">
              <Label>Metodo de valuacion</Label>
              <div className="flex items-center gap-2">
                  <Select
                    value={metodoValuacionSeleccionado}
                    disabled={!puedeEditarMetodoValuacion || saving || cargandoMetodosValuacion}
                    onValueChange={(value) => abrirParametrizarMetodoConSeleccion(value as MetodoValuacion)}
                  >
                  <SelectTrigger className="h-9 w-[11.5rem]">
                    {cargandoMetodosValuacion ? (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        ...
                      </span>
                    ) : (
                      <SelectValue />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {metodosValuacionOpciones.map((opcion) => (
                      <SelectItem key={opcion.codigo} value={opcion.codigo}>
                        {opcion.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  disabled={!puedeEditarMetodoValuacion || saving || cargandoMetodosValuacion}
                  title="Parametrizar metodo de valuacion"
                  aria-label="Parametrizar metodo de valuacion"
                  onClick={abrirParametrizarMetodo}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {errorMetodosValuacion ? (
                <p className="text-xs text-destructive">{errorMetodosValuacion}</p>
              ) : null}
              {!puedeEditarMetodoValuacion ? (
                <p className="text-xs text-muted-foreground max-w-[14rem]">
                  Requiere ancla de tenant en el JWT.
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 sm:ml-auto sm:self-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-2"
                onClick={() => abrirModalInventario(null, 'parametrizacion')}
              >
                <LayoutGrid className="h-4 w-4" />
                Parametrizacion menu
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 gap-2"
                onClick={() => abrirModalInventario(null, 'autorizacion')}
              >
                <ShieldCheck className="h-4 w-4" />
                Autorizacion formulario
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {tarjetasGrid.map((item) => {
            const Icon = item.icon;
            const displayPath = tarjetasDinamicas.length ? item.path : pathsDesdeSeguridad[item.tab] ?? item.path;
            const busy = tarjetaBusyId === item.tarjetaId;
            return (
              <div
                key={`${item.tab}-${item.path}-${item.tarjetaId ?? 'static'}`}
                className="flex flex-col rounded-lg border border-border bg-card p-4 text-left shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background">
                    <Icon className="h-4 w-4" />
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      if (typeof onNavigateTab === 'function') onNavigateTab(item.tab);
                    }}
                  >
                    Abrir
                  </Button>
                </div>
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</p>
                <p className="mt-3 break-all rounded-md bg-muted/60 px-2 py-1 font-mono text-[11px] text-muted-foreground">
                  {displayPath}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    disabled={busy}
                    onClick={() =>
                      abrirModalInventario(
                        {
                          ...item,
                          path: displayPath,
                        },
                        'parametrizacion',
                      )
                    }
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Parametrizar menu
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    disabled={busy}
                    onClick={() =>
                      abrirModalInventario(
                        {
                          ...item,
                          path: displayPath,
                        },
                        'autorizacion',
                      )
                    }
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Autorizar
                  </Button>
                  {esDios ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        disabled={busy || !item.tarjetaId}
                        title={
                          item.tarjetaId
                            ? 'Actualizar metadata de la tarjeta'
                            : 'Registra la tarjeta desde Autorizar y guardar'
                        }
                        onClick={() => abrirModalEditarTarjeta(item)}
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Pencil className="h-3.5 w-3.5" />}
                        Actualizar
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        disabled={busy || !item.tarjetaId}
                        title={item.tarjetaId ? 'Quitar del menu dinamico' : 'Sin tarjeta registrada'}
                        onClick={() => void eliminarTarjeta(item)}
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        Eliminar
                      </Button>
                      <AuditoriaCrudButton
                        entidad="INVENTARIO_CONFIG_TARJETA"
                        entidadId={item.tarjetaId || undefined}
                        titulo={`Auditoría de ${item.title}`}
                      />
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <InventarioFormulariosTenantModal
        modules={modulosGrid.map(({ tab, title, description, path }) => ({ tab, title, description, path }))}
        onFormulariosAutorizacionApplied={() => void refreshPathsDesdeSeguridad()}
        openParametrizacion={modalParametrizacionOpen}
        onOpenParametrizacionChange={(next) => {
          setModalParametrizacionOpen(next);
          if (!next && !modalAutorizacionOpen) setModalFocusTarjeta(null);
        }}
        openAutorizacion={modalAutorizacionOpen}
        onOpenAutorizacionChange={(next) => {
          setModalAutorizacionOpen(next);
          if (!next && !modalParametrizacionOpen) setModalFocusTarjeta(null);
        }}
        focusModulePath={modalFocusTarjeta?.catalogPath ?? null}
        focusTarjeta={modalFocusTarjeta}
        alcanceTenantSuperAdminId={tenantSuperAdminId}
        showTrigger={false}
      />

      <Dialog
        open={editarTarjetaOpen}
        onOpenChange={(next) => {
          if (!editarTarjetaSaving) {
            setEditarTarjetaOpen(next);
            if (!next) setEditarTarjetaForm(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-lg overflow-y-auto border-border bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5" />
              Actualizar tarjeta
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Edita el nombre y los datos visibles en ConfigInventario. Se guarda con{' '}
              <code className="rounded bg-muted px-1 text-xs">PUT /api/inventario/config/tarjetas/:id</code>
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-configinventario-1" tema="tarjeta de inventario" bloques={AYUDA_TARJETA_INVENTARIO} />
          {editarTarjetaForm ? (
            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="tarjeta-titulo">Nombre (titulo)</Label>
                <Input
                  id="tarjeta-titulo"
                  value={editarTarjetaForm.titulo}
                  disabled={editarTarjetaSaving}
                  onChange={(e) =>
                    setEditarTarjetaForm((prev) => (prev ? { ...prev, titulo: e.target.value } : prev))
                  }
                  placeholder="Ej. Configuracion - TRM"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tarjeta-descripcion">Descripcion</Label>
                <Textarea
                  id="tarjeta-descripcion"
                  rows={3}
                  value={editarTarjetaForm.descripcion}
                  disabled={editarTarjetaSaving}
                  onChange={(e) =>
                    setEditarTarjetaForm((prev) => (prev ? { ...prev, descripcion: e.target.value } : prev))
                  }
                  placeholder="Texto bajo el titulo en la tarjeta"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tarjeta-path">Path del menu (dinamico)</Label>
                <Input
                  id="tarjeta-path"
                  value={editarTarjetaForm.path}
                  disabled={editarTarjetaSaving}
                  onChange={(e) =>
                    setEditarTarjetaForm((prev) => (prev ? { ...prev, path: e.target.value } : prev))
                  }
                  placeholder="/admin/inventarios/..."
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Ruta que se muestra en la tarjeta y usa el menu de inventario.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tarjeta-modulo">Modulo catalogo (moduloPath)</Label>
                <Input
                  id="tarjeta-modulo"
                  value={editarTarjetaForm.moduloPath}
                  disabled={editarTarjetaSaving}
                  onChange={(e) =>
                    setEditarTarjetaForm((prev) => (prev ? { ...prev, moduloPath: e.target.value } : prev))
                  }
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Enlace con el modulo del catalogo para autorizaciones.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Pestana (tab)</Label>
                  <Select
                    value={editarTarjetaForm.tab}
                    disabled={editarTarjetaSaving}
                    onValueChange={(value) =>
                      setEditarTarjetaForm((prev) =>
                        prev ? { ...prev, tab: value as InventarioTabValue } : prev,
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tabsCatalogo.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tarjeta-orden">Orden en rejilla</Label>
                  <Input readOnly aria-description="Orden asignado automáticamente al guardar"
                    id="tarjeta-orden"
                    type="number"
                    min={0}
                    step={1}
                    value={editarTarjetaForm.orden}
                    disabled={editarTarjetaSaving}
                    onChange={(e) =>
                      setEditarTarjetaForm((prev) => (prev ? { ...prev, orden: e.target.value } : prev))
                    }
                  />
                </div>
              </div>
            </div>
          ) : null}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={editarTarjetaSaving}
              onClick={() => {
                setEditarTarjetaOpen(false);
                setEditarTarjetaForm(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={editarTarjetaSaving || !editarTarjetaForm}
              onClick={() => void guardarEditarTarjeta()}
            >
              {editarTarjetaSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar cambios
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5" />
              Configuracion de compras
            </CardTitle>
            <CardDescription>
              Define si las ordenes de compra reciben inventario al guardar o si quedan pendientes para comprobante manual.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0"
            title="Ayuda sobre recepcion automatica"
            aria-label="Ayuda sobre recepcion automatica"
            onClick={() => setAyudaComprasOpen(true)}
          >
            <Info className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <Label>Recepcion automatica al guardar OC</Label>
              <p className="text-sm text-muted-foreground">
                {recepcionAutomatica
                  ? 'Guardar orden crea la OC, genera el comprobante y registra la entrada completa.'
                  : 'Guardar orden deja la OC abierta; la entrada se registra despues desde Comprobante entrada.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-muted-foreground">Manual</span>
              <Switch
                checked={recepcionAutomatica}
                disabled={saving}
                onCheckedChange={(checked) => void guardarConfigCompras({ recepcionAutomatica: checked })}
                aria-label="Configurar recepcion automatica de compras"
              />
              <span className="text-xs font-medium text-foreground">Automatico</span>
            </div>
          </div>

          <div className="mt-4 space-y-2 rounded-md border border-border bg-muted/40 p-4">
            <Label>Ámbitos de reglas de impuesto en órdenes de compra</Label>
            <p className="text-sm text-muted-foreground">
              Marca ámbitos para restringir qué reglas contables aplican a las OC. Sin ámbitos marcados,
              el alcance es dinámico: se consideran todas las reglas de IVA activas de reglascontables.
              Sin reglas activas, el impuesto de la OC se digita manualmente.
            </p>
            {ambitosCatalogo.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay ámbitos activos en el catálogo.</p>
            ) : (
              <div className="flex flex-wrap gap-4">
                {ambitosCatalogo.map((ambito) => {
                  const marcado = ambitosReglaImpuestoLocal.includes(ambito.codigo);
                  return (
                    <div key={ambito.codigo} className="flex items-center gap-2">
                      <Checkbox
                        id={`ambito-oc-${ambito.codigo}`}
                        checked={marcado}
                        disabled={saving}
                        onCheckedChange={() => void toggleAmbitoReglaImpuesto(ambito.codigo)}
                      />
                      <Label htmlFor={`ambito-oc-${ambito.codigo}`} className="cursor-pointer font-normal">
                        {ambito.codigo} — {ambito.nombre}
                      </Label>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={ayudaComprasOpen} onOpenChange={setAyudaComprasOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-lg overflow-y-auto border-border bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              Recepcion automatica de compras
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Esta configuracion define cuanto trabajo hace el sistema al guardar una orden de compra.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-6">
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <p className="font-medium text-foreground">Automatico</p>
              <p className="text-muted-foreground">
                Optimiza compras recibidas de inmediato: crea la OC, genera el comprobante de entrada, registra la recepcion total y actualiza inventario en un solo flujo.
              </p>
            </div>
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <p className="font-medium text-foreground">Manual</p>
              <p className="text-muted-foreground">
                Conserva la OC abierta cuando la mercancia se recibe despues o por partes. La entrada se registra luego desde Comprobante entrada.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={paramMetodoOpen} onOpenChange={(open) => !paramMetodoSaving && setParamMetodoOpen(open)}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-md overflow-y-auto border-border bg-background text-foreground">
          <DialogHeader>
            <DialogTitle>Parametrizar metodo de valuacion</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Opciones desde el servidor (GET). Al guardar se aplica con PUT.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-configinventario-3" tema="método de valuación" bloques={AYUDA_METODO_VALUACION} />
          <div className="space-y-3 py-2">
            <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
              <div className="space-y-2">
                <Label>Metodo</Label>
                <Select
                  value={paramMetodoDraft}
                  disabled={paramMetodoSaving || cargandoMetodosValuacion}
                  onValueChange={(value) => setParamMetodoDraft(value as MetodoValuacion)}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {metodosValuacionOpciones.map((opcion) => (
                      <SelectItem key={opcion.codigo} value={opcion.codigo}>
                        {opcion.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="inventario-metodo-anio-fiscal">Anio fiscal</Label>
                <Input
                  id="inventario-metodo-anio-fiscal"
                  type="number"
                  min={2000}
                  max={2100}
                  step={1}
                  value={paramMetodoAnioDraft}
                  disabled={paramMetodoSaving}
                  onChange={(event) => setParamMetodoAnioDraft(event.target.value)}
                />
              </div>
            </div>
            {metodosValuacionOpciones.find((o) => o.codigo === paramMetodoDraft)?.descripcion ? (
              <p className="text-sm text-muted-foreground">
                {metodosValuacionOpciones.find((o) => o.codigo === paramMetodoDraft)?.descripcion}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              El anio fiscal se guarda en la configuracion y se usa para bloquear cambios cuando ya existan movimientos.
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={paramMetodoSaving}
              onClick={() => setParamMetodoOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={paramMetodoSaving || !puedeEditarMetodoValuacion}
              onClick={() => void guardarParametrizacionMetodo()}
            >
              {paramMetodoSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

}
