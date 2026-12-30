import { type TarifaReglaContable } from '@/app/services/reglasContablesService';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { reglasContablesUi } from './reglasContablesUi';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useTarifaReglaContableFormSubmodal } from './hooks/useTarifaReglaContableFormSubmodal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TARIFAS_REGLA } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: TarifaReglaContable | null;
  onGuardada?: () => void;
  tiposRefreshKey?: number;
  ambitosRefreshKey?: number;
};


export default function TarifaReglaContableFormSubmodal({
  open, onOpenChange, saving = false, registro = null, onGuardada, ambitosRefreshKey = 0,
}: Props): React.ReactElement {
  const {
    esEdicion,
    bloqueo,
    draft,
    setDraft,
    submitting,
    ambitos,
    guardar,
    cambiarApertura,
  } = useTarifaReglaContableFormSubmodal({ open, onOpenChange, registro, onGuardada, ambitosRefreshKey });

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className={reglasContablesUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar tarifa' : 'Nueva tarifa'}</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            Porcentajes predefinidos (IVA 19%, margen 30%, etc.) asociables a un ámbito del catálogo.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-tarifareglacontableformsubmodal-1" tema="tarifa" bloques={AYUDA_TARIFAS_REGLA} />
        <BloqueoFormularioAviso estado={bloqueo} />
        <div className={reglasContablesUi.section}>
          <div className="space-y-2">
            <Label>Código</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.codigo}
              onChange={(e) => setDraft((p) => ({ ...p, codigo: e.target.value }))}
              placeholder="Ej: IVA_19"
              disabled={esEdicion || submitting || saving}
            />
          </div>
          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input className={reglasContablesUi.input} value={draft.nombre} onChange={(e) => setDraft((p) => ({ ...p, nombre: e.target.value }))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Valor (%)</Label>
              <Input type="number" min={0} max={100} step="0.01" className={reglasContablesUi.input} value={draft.valor} onChange={(e) => setDraft((p) => ({ ...p, valor: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Ámbito (catálogo)</Label>
              <Select value={draft.ambitoCodigo || '__NINGUNO__'} onValueChange={(v) => setDraft((p) => ({ ...p, ambitoCodigo: v === '__NINGUNO__' ? '' : v }))}>
                <SelectTrigger className={reglasContablesUi.input}><SelectValue placeholder="Cualquier ámbito" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NINGUNO__">Cualquier ámbito</SelectItem>
                  {ambitos.map((a) => (
                    <SelectItem key={a.codigo} value={a.codigo}>{a.codigo} — {a.nombre}</SelectItem>
                  ))}
                  {draft.ambitoCodigo && !ambitos.some((a) => a.codigo === draft.ambitoCodigo) && (
                    <SelectItem value={draft.ambitoCodigo}>{draft.ambitoCodigo} — (no está en el catálogo)</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Relación dinámica con el catálogo de ámbitos (ambitoreglacontables).
          </p>
          <div className="flex items-center gap-2">
            <Checkbox id="tarifa-activa" checked={draft.estado} onCheckedChange={(c) => setDraft((p) => ({ ...p, estado: c === true }))} />
            <Label htmlFor="tarifa-activa" className="font-normal cursor-pointer">Activa</Label>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" className={reglasContablesUi.btnPrimary} onClick={() => void guardar()} disabled={submitting || saving || bloqueo.soloLectura}>
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
