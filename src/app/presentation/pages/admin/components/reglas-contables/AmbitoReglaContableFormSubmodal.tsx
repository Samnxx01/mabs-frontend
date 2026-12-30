import { Pencil, Plus } from 'lucide-react';
import { type AmbitoReglaContable } from '@/app/services/reglasContablesService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { reglasContablesUi } from './reglasContablesUi';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useAmbitoReglaContableFormSubmodal } from './hooks/useAmbitoReglaContableFormSubmodal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_AMBITOS_REGLA } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';


type AmbitoReglaContableFormSubmodalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: AmbitoReglaContable | null;
  onGuardada?: () => void;
};


const SIN_TIPO = '__SIN_TIPO__';


export default function AmbitoReglaContableFormSubmodal({
  open,
  onOpenChange,
  saving = false,
  registro = null,
  onGuardada,
}: AmbitoReglaContableFormSubmodalProps): React.ReactElement {
  const {
    esEdicion,
    bloqueo,
    draft,
    setDraft,
    submitting,
    tenantOptions,
    tenantsSel,
    capacidadAlcance,
    guardarAlcance,
    guardandoAlcance,
    tipos,
    toggleTenant,
    guardar,
    cambiarApertura,
  } = useAmbitoReglaContableFormSubmodal({ open, onOpenChange, registro, onGuardada });

  return (
    <Dialog
      open={open}
      onOpenChange={cambiarApertura}
    >
      <DialogContent className={reglasContablesUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar tipo de ámbito' : 'Nuevo tipo de ámbito'}</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            Los ámbitos clasifican si una regla aplica en compra, venta o en ambos flujos.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-ambitoreglacontableformsubmodal-1" tema="ámbito" bloques={AYUDA_AMBITOS_REGLA} />
        <BloqueoFormularioAviso estado={bloqueo} />

        <div className={reglasContablesUi.section}>
          <div className="space-y-2">
            <Label>Código del ámbito</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.codigo}
              onChange={(e) => setDraft((prev) => ({ ...prev, codigo: e.target.value }))}
              placeholder="Ej: EXPORTACION"
              disabled={esEdicion || submitting || saving}
            />
          </div>
          <div className="space-y-2">
            <Label>Nombre visible</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.nombre}
              onChange={(e) => setDraft((prev) => ({ ...prev, nombre: e.target.value }))}
              placeholder="Exportación"
            />
          </div>
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.descripcion}
              onChange={(e) => setDraft((prev) => ({ ...prev, descripcion: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Tipo de regla (catálogo)</Label>
            <Select
              value={draft.tipoReglaCodigo || SIN_TIPO}
              onValueChange={(v) => setDraft((prev) => ({ ...prev, tipoReglaCodigo: v === SIN_TIPO ? '' : v }))}
            >
              <SelectTrigger className={reglasContablesUi.input}>
                <SelectValue placeholder="Selecciona un tipo del catálogo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SIN_TIPO}>— Sin tipo asociado —</SelectItem>
                {tipos.map((t) => (
                  <SelectItem key={t.codigo} value={t.codigo}>
                    {t.codigo} — {t.nombre}
                  </SelectItem>
                ))}
                {draft.tipoReglaCodigo && !tipos.some((t) => t.codigo === draft.tipoReglaCodigo) && (
                  <SelectItem value={draft.tipoReglaCodigo}>{draft.tipoReglaCodigo} — (no está en el catálogo)</SelectItem>
                )}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Relación dinámica con tiporeglacontablecatalogos. Al autorizar varios tenants, el tipo debe existir activo en el catálogo de cada uno.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="ambito-regla-activo"
              checked={draft.estado}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, estado: checked === true }))}
              disabled={submitting || saving}
            />
            <Label htmlFor="ambito-regla-activo" className="cursor-pointer font-normal">
              Activo en catálogo
            </Label>
          </div>

          {!esEdicion && tenantOptions.length > 0 && capacidadAlcance.puedeParametrizar && (
            <div className="space-y-2">
              <Label>Tenants autorizados</Label>
              <p className="text-xs text-muted-foreground">
                Selecciona a quién se le autoriza este ámbito. Sin selección, aplica solo a tu tenant actual.
              </p>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
                {tenantOptions.map((option) => (
                  <div key={option.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`ambito-tenant-${option.value}`}
                      checked={tenantsSel.includes(option.value)}
                      onCheckedChange={() => toggleTenant(option.value)}
                      disabled={submitting || saving}
                    />
                    <Label htmlFor={`ambito-tenant-${option.value}`} className="cursor-pointer font-normal">
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
              {capacidadAlcance.error && <p role="alert" className="text-sm text-destructive">{capacidadAlcance.error}</p>}
              <Button type="button" size="sm" disabled={submitting || saving || guardandoAlcance || capacidadAlcance.loading || Boolean(capacidadAlcance.error)} onClick={() => void guardarAlcance()}>
                {guardandoAlcance ? 'Guardando alcance...' : 'Guardar alcance de existentes y nuevos'}
              </Button>
              <p className="text-xs text-muted-foreground">Guarda los tenants para nuevos ámbitos sin crear un ámbito incompleto.</p>
              {tenantsSel.length > 0 && (
                <p className="text-xs text-muted-foreground">{tenantsSel.length} tenant(s) seleccionado(s).</p>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="button"
            className={reglasContablesUi.btnPrimary}
            onClick={() => void guardar()}
            disabled={saving || submitting || guardandoAlcance || bloqueo.soloLectura}
          >
            {esEdicion ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            {esEdicion ? 'Guardar cambios' : 'Guardar ámbito'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
