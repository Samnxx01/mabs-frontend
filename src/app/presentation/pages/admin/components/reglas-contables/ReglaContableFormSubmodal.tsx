import { CircleHelp, Pencil, Plus } from 'lucide-react';
import { type BaseCalculoRegla, type ReglaContable } from '@/app/services/reglasContablesService';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import InventarioCodigoPresetField from '../inventario-ajuste/InventarioCodigoPresetField';
import ReglaProductosMatriz from './ReglaProductosMatriz';
import AmbitoReglaContableModal from './AmbitoReglaContableModal';
import AmbitoReglaContableSelect from './AmbitoReglaContableSelect';
import TipoReglaContableModal from './TipoReglaContableModal';
import TipoReglaContableSelect from './TipoReglaContableSelect';
import TarifaReglaContableModal from './TarifaReglaContableModal';
import TarifaReglaContableSelect from './TarifaReglaContableSelect';
import { BASES_CALCULO_REGLA } from './reglasContablesConstants';
import { reglasContablesUi } from './reglasContablesUi';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useReglaContableFormSubmodal } from './hooks/useReglaContableFormSubmodal';
import { ReglaContableFormSubmodalProps, backendId, categoriaLabel } from './hooks/reglaContableFormSubmodalTipos';

export default function ReglaContableFormSubmodal(props: ReglaContableFormSubmodalProps): React.ReactElement {
  const { open, saving = false, registro = null, tiposRefreshKey = 0, ambitosRefreshKey = 0, tarifasRefreshKey = 0, onAbrirParametrizacionTipos, onAbrirParametrizacionAmbitos, onAbrirParametrizacionTarifas } = props;
  const {
    esEdicion,
    bloqueo,
    toggleTenant,
    guardar,
    handleOpenChange,
    toggleCategoria,
    draft,
    setDraft,
    submitting,
    ayudaBasesVisible,
    setAyudaBasesVisible,
    tipoModalLocalOpen,
    setTipoModalLocalOpen,
    ambitoModalLocalOpen,
    setAmbitoModalLocalOpen,
    tarifaModalLocalOpen,
    setTarifaModalLocalOpen,
    tiposKeyLocal,
    setTiposKeyLocal,
    ambitosKeyLocal,
    setAmbitosKeyLocal,
    tarifasKeyLocal,
    setTarifasKeyLocal,
    categorias,
    presetsDinamicos,
    tenantOptions,
    tenantsSel,
    capacidadAlcance,
    guardarAlcance,
    guardandoAlcance,
  } = useReglaContableFormSubmodal(props);

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={reglasContablesUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar regla contable' : 'Nueva regla contable'}</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            {esEdicion
              ? 'El código no se modifica. Ajusta tarifas, base de cálculo y ámbito (compra/venta).'
              : 'Define impuestos, retenciones, márgenes o reglas comerciales para el cálculo de precios.'}
          </DialogDescription>
        </DialogHeader>
        <BloqueoFormularioAviso estado={bloqueo} />

        <div className={reglasContablesUi.section}>
          {!esEdicion ? (
            <InventarioCodigoPresetField<ReglaContable>
              value={draft.codigo}
              onChange={(codigo) => setDraft((prev) => ({ ...prev, codigo }))}
              presets={presetsDinamicos}
              disabled={submitting || saving}
              label="Código"
              onPresetPick={(preset) =>
                setDraft((prev) => ({
                  ...prev,
                  codigo: preset.codigo,
                  nombre: preset.nombre,
                  tipo: preset.tipo,
                  tarifa: String(preset.tarifa ?? 0),
                  montoFijo: String(preset.montoFijo ?? 0),
                  baseCalculo: preset.baseCalculo,
                  aplicaEn: preset.aplicaEn,
                  orden: String(preset.orden ?? 0),
                  aplicaEnCarrito: preset.aplicaEnCarrito === true,
                  categoriasAplicacion: [],
                }))
              }
            />
          ) : (
            <div className="space-y-2">
              <Label>Código</Label>
              <Input className={reglasContablesUi.input} value={draft.codigo} disabled />
            </div>
          )}

          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.nombre}
              onChange={(e) => setDraft((prev) => ({ ...prev, nombre: e.target.value }))}
              placeholder="IVA venta 19%"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TipoReglaContableSelect
              value={draft.tipo}
              onChange={(codigo) =>
                setDraft((prev) => ({ ...prev, tipo: codigo, tarifaCodigo: '', tarifa: '0' }))
              }
              disabled={submitting || saving || Boolean(registro?.esSistema)}
              refreshKey={tiposRefreshKey + tiposKeyLocal}
              onParametrizar={() => {
                if (onAbrirParametrizacionTipos) onAbrirParametrizacionTipos();
                else setTipoModalLocalOpen(true);
              }}
            />
            <AmbitoReglaContableSelect
              value={draft.aplicaEn}
              onChange={(codigo) =>
                setDraft((prev) => ({
                  ...prev,
                  aplicaEn: codigo,
                  categoriasAplicacion: [],
                  productosAplicacion: [],
                }))
              }
              disabled={submitting || saving}
              label="Ámbito (compra / venta)"
              refreshKey={ambitosRefreshKey + ambitosKeyLocal}
              onParametrizar={() => {
                if (onAbrirParametrizacionAmbitos) onAbrirParametrizacionAmbitos();
                else setAmbitoModalLocalOpen(true);
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TarifaReglaContableSelect
              value={draft.tarifaCodigo}
              tarifaValor={draft.tarifa}
              tipoReglaCodigo={draft.tipo}
              onChange={(codigo, _t, valor) =>
                setDraft((prev) => ({ ...prev, tarifaCodigo: codigo, tarifa: valor }))
              }
              disabled={submitting || saving}
              refreshKey={tarifasRefreshKey + tarifasKeyLocal}
              onParametrizar={() => {
                if (onAbrirParametrizacionTarifas) onAbrirParametrizacionTarifas();
                else setTarifaModalLocalOpen(true);
              }}
            />
            <div className="space-y-2">
              <Label>Monto fijo (COP)</Label>
              <Input
                type="number"
                min={0}
                className={reglasContablesUi.input}
                value={draft.montoFijo}
                onChange={(e) => setDraft((prev) => ({ ...prev, montoFijo: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
<div className="flex items-center justify-between gap-2">
                <Label>Base de cálculo</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setAyudaBasesVisible((visible) => !visible)}
                  aria-expanded={ayudaBasesVisible}
                >
                  <CircleHelp className="h-4 w-4" />
                  ¿Qué hace cada base?
                </Button>
              </div>
              <Select
                value={draft.baseCalculo}
                onValueChange={(value) =>
                  setDraft((prev) => ({ ...prev, baseCalculo: value as BaseCalculoRegla }))
                }
                disabled={submitting || saving}
              >
                <SelectTrigger className={reglasContablesUi.input}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BASES_CALCULO_REGLA.map((b) => (
                    <SelectItem key={b.value} value={b.value}>
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className={reglasContablesUi.description}>
                Precio final indica que el IVA ya está incluido: se extrae para informar la base gravable y no se suma nuevamente al subtotal.
              </p>
            </div>
          </div>

          {ayudaBasesVisible && (
            <div className="space-y-3 rounded-md border border-border bg-muted/40 p-4 text-sm">
              <div>
                <p className="font-semibold">Costo</p>
                <p className="text-xs text-muted-foreground">
                  Calcula la tarifa sobre el costo del producto. Se usa principalmente en compras y reglas de margen.
                  Ejemplo: costo $100.000 × 19% = $19.000.
                </p>
              </div>
              <div>
                <p className="font-semibold">Subtotal comercial</p>
                <p className="text-xs text-muted-foreground">
                  Calcula sobre el valor comercial después de descuentos y suma el resultado al total.
                  Ejemplo: subtotal $100.000 + IVA 19% = total $119.000.
                </p>
              </div>
              <div>
                <p className="font-semibold">Monto de impuesto</p>
                <p className="text-xs text-muted-foreground">
                  Calcula sobre los impuestos acumulados previamente. Sirve para reglas encadenadas; el orden de las reglas afecta el resultado.
                </p>
              </div>
              <div>
                <p className="font-semibold">Precio final</p>
                <p className="text-xs text-muted-foreground">
                  Indica que el impuesto ya está incluido. El sistema lo extrae para obtener la base gravable y no aumenta el total.
                  Ejemplo: precio $119.000 → base $100.000 + IVA incluido $19.000.
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            El código DIAN, su lista y si suma o resta al total se heredan del <span className="font-medium">tipo de regla</span> seleccionado (parametrízalo en «Parametrizar tipos»).
          </p>

          <div className="space-y-2">
            <Label>Descripción</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.descripcion}
              onChange={(e) => setDraft((prev) => ({ ...prev, descripcion: e.target.value }))}
            />
          </div>

          {!esEdicion && tenantOptions.length > 0 && capacidadAlcance.puedeParametrizar && (
            <div className="space-y-2">
              <Label>Tenants autorizados</Label>
              <p className="text-xs text-muted-foreground">
                Selecciona a quién se le autoriza esta regla. Sin selección, aplica solo a tu tenant actual.
                Cada tenant debe tener el tipo y el ámbito activos en su catálogo.
              </p>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
                {tenantOptions.map((option) => (
                  <div key={option.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`regla-tenant-${option.value}`}
                      checked={tenantsSel.includes(option.value)}
                      onCheckedChange={() => toggleTenant(option.value)}
                      disabled={submitting || saving}
                    />
                    <Label htmlFor={`regla-tenant-${option.value}`} className="cursor-pointer font-normal">
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
              {capacidadAlcance.error && <p role="alert" className="text-sm text-destructive">{capacidadAlcance.error}</p>}
              <Button type="button" size="sm" disabled={submitting || saving || guardandoAlcance || capacidadAlcance.loading || Boolean(capacidadAlcance.error)} onClick={() => void guardarAlcance()}>
                {guardandoAlcance ? 'Guardando alcance...' : 'Guardar alcance de existentes y nuevos'}
              </Button>
              <p className="text-xs text-muted-foreground">DIOS raíz aplica el alcance a todos los registros existentes de este formulario y a las nuevas altas, conservando propietarios y estados.</p>
              {tenantsSel.length > 0 && (
                <p className="text-xs text-muted-foreground">{tenantsSel.length} tenant(s) seleccionado(s).</p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Checkbox
              id="regla-contable-activa"
              checked={draft.estado}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, estado: checked === true }))}
              disabled={submitting || saving}
            />
            <Label htmlFor="regla-contable-activa" className="cursor-pointer font-normal">
              Activa en catálogo
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="regla-contable-carrito"
              checked={draft.aplicaEnCarrito}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, aplicaEnCarrito: checked === true }))}
              disabled={submitting || saving}
            />
            <Label htmlFor="regla-contable-carrito" className="cursor-pointer font-normal">
              Aplicar masivamente a productos de venta
            </Label>
          </div>

          {draft.aplicaEnCarrito || draft.aplicaEn === 'COMPRA' ? (
            <div className="space-y-2 rounded-md border border-border p-3">
              <div>
                <Label>Categorias de aplicacion</Label>
                <p className={reglasContablesUi.description}>
                  {draft.aplicaEn === 'COMPRA'
                    ? 'Si no seleccionas categorias, se aplica a todos los productos del catálogo.'
                    : 'Si no seleccionas categorias, se aplica a todos los productos de venta.'}
                </p>
              </div>
              {categorias.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay categorias activas.</p>
              ) : (
                <div className="grid max-h-48 gap-2 overflow-auto sm:grid-cols-2">
                  {categorias.map((categoria) => {
                    const id = backendId(categoria);
                    const checked = draft.categoriasAplicacion.includes(id);
                    return (
                      <label key={id} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                        <Checkbox
                          checked={checked}
                          disabled={submitting || saving}
                          onCheckedChange={(value) => toggleCategoria(id, value === true)}
                        />
                        <span className="min-w-0 truncate">
                          {categoriaLabel(categoria)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
              {(draft.aplicaEn === 'COMPRA' || draft.categoriasAplicacion.length > 0) && (
                <ReglaProductosMatriz
                  codigo={draft.codigo || (registro?.codigo ?? '')}
                  categorias={draft.categoriasAplicacion}
                  selectedIds={draft.productosAplicacion}
                  onChange={(ids) => setDraft((prev) => ({ ...prev, productosAplicacion: ids }))}
                  disabled={submitting || saving}
                  ambito={draft.aplicaEn}
                  catalogo={draft.aplicaEnCarrito ? 'VENTA' : 'GENERAL'}
                />
              )}
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="button"
            className={reglasContablesUi.btnPrimary}
            onClick={() => void guardar()}
            disabled={saving || submitting || guardandoAlcance || bloqueo.soloLectura}
          >
            {esEdicion ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            {esEdicion ? 'Guardar cambios' : 'Guardar regla'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {!onAbrirParametrizacionTipos ? (
      <TipoReglaContableModal
        open={tipoModalLocalOpen}
        onOpenChange={setTipoModalLocalOpen}
        saving={saving}
        onTiposActualizados={() => {
          setTiposKeyLocal((k) => k + 1);
          setTarifasKeyLocal((k) => k + 1);
        }}
      />
    ) : null}
    {!onAbrirParametrizacionAmbitos ? (
      <AmbitoReglaContableModal
        open={ambitoModalLocalOpen}
        onOpenChange={setAmbitoModalLocalOpen}
        saving={saving}
        onAmbitosActualizados={() => setAmbitosKeyLocal((k) => k + 1)}
      />
    ) : null}
    {!onAbrirParametrizacionTarifas ? (
      <TarifaReglaContableModal
        open={tarifaModalLocalOpen}
        onOpenChange={setTarifaModalLocalOpen}
        saving={saving}
        tiposRefreshKey={tiposRefreshKey + tiposKeyLocal}
        ambitosRefreshKey={ambitosRefreshKey + ambitosKeyLocal}
        onTarifasActualizadas={() => setTarifasKeyLocal((k) => k + 1)}
      />
    ) : null}
    </>
  );

}
