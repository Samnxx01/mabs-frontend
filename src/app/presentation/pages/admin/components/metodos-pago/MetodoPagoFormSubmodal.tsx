import { Landmark, Pencil, Plus } from 'lucide-react';
import { type MedioPagoDian, type MetodoPagoCatalogo } from '@/app/services/metodoPagoService';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { reglasContablesUi } from '../reglas-contables/reglasContablesUi';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { nombreBancoVisible } from '@/app/utils/nombreBanco';
import { useMetodoPagoFormSubmodal } from '../hooks/useMetodoPagoFormSubmodal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_METODO_PAGO } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: MetodoPagoCatalogo | null;
  onGuardada?: () => void;
};


export default function MetodoPagoFormSubmodal({
  open, onOpenChange, saving = false, registro = null, onGuardada,
}: Props): React.ReactElement {
  const {
    esEdicion,
    bloqueo,
    draft,
    setDraft,
    submitting,
    mediosDian,
    bancosActivos,
    guardar,
    cambiarCodigo,
    cambiarModoBancos,
    alternarTodosLosBancos,
    marcarBanco,
    cambiarApertura,
  } = useMetodoPagoFormSubmodal({ open, onOpenChange, registro, onGuardada });

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className={reglasContablesUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar método de pago' : 'Nuevo método de pago'}</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            Defina el método y a qué medio de pago DIAN (Lista 15A) mapea para la factura electrónica.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-metodo-pago" tema="método de pago" bloques={AYUDA_METODO_PAGO} />
        <BloqueoFormularioAviso estado={bloqueo} />
        <div className={reglasContablesUi.section}>
          <div className="space-y-2">
            <Label>Código</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.codigo}
              disabled={esEdicion}
              onChange={(e) => cambiarCodigo(e.target.value)}
              placeholder="Ej: NEQUI"
            />
          </div>
          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.nombre}
              onChange={(e) => setDraft((p) => ({ ...p, nombre: e.target.value }))}
              placeholder="Ej: Efectivo, PSE, Nequi o Tarjeta"
            />
          </div>
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Input
              className={reglasContablesUi.input}
              value={draft.descripcion}
              onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Medio de pago DIAN</Label>
            <Select
              value={draft.medioPagoDian}
              onValueChange={(value) => setDraft((p) => ({ ...p, medioPagoDian: value as MedioPagoDian }))}
            >
              <SelectTrigger className={reglasContablesUi.input}>
                <SelectValue placeholder="Selecciona el medio DIAN" />
              </SelectTrigger>
              <SelectContent>
                {mediosDian.map(medio => (
                  <SelectItem key={medio.codigo} value={medio.codigo}>
                    {medio.codigo} — {medio.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Asociación con catálogo bancario</Label>
            <Select
              value={draft.modoBancos}
              onValueChange={cambiarModoBancos}
            >
              <SelectTrigger id="select-modo-bancos-metodo-pago" className={reglasContablesUi.input}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NINGUNO">Sin banco — efectivo, tarjeta u otro</SelectItem>
                <SelectItem value="UNICO">Un banco — Nequi u otra entidad</SelectItem>
                <SelectItem value="MULTIPLE">Múltiples bancos — grupo PSE</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {draft.modoBancos === 'UNICO' && (
            <div className="space-y-2">
              <Label>Entidad bancaria</Label>
              <Select
                value={draft.bancosAsociados[0] || ''}
                onValueChange={(value) => setDraft((p) => ({ ...p, bancosAsociados: [value] }))}
              >
                <SelectTrigger id="select-banco-unico-metodo-pago" className={reglasContablesUi.input}>
                  <SelectValue placeholder="Seleccione una entidad" />
                </SelectTrigger>
                <SelectContent>
                  {bancosActivos.map((banco) => (
                    <SelectItem key={banco.sfcId} value={banco.sfcId}>
                      {nombreBancoVisible(banco.nombreCorto, banco.nombre)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {draft.modoBancos === 'MULTIPLE' && (
            <div className="space-y-2 rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <Label className="flex items-center gap-2">
                  <Landmark className="h-4 w-4" /> Bancos del grupo PSE
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={alternarTodosLosBancos}
                >
                  {draft.bancosAsociados.length === bancosActivos.length ? 'Limpiar' : 'Seleccionar todos'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Seleccione las entidades que se mostrarán agrupadas bajo el método PSE.
              </p>
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {bancosActivos.map((banco) => (
                  <label key={banco.sfcId} className="flex cursor-pointer items-center gap-2 rounded p-1.5 text-sm hover:bg-muted/50">
                    <Checkbox
                      checked={draft.bancosAsociados.includes(banco.sfcId)}
                      onCheckedChange={(checked) => marcarBanco(banco.sfcId, checked === true)}
                    />
                    <span>{nombreBancoVisible(banco.nombreCorto, banco.nombre)}</span>
                  </label>
                ))}
                {bancosActivos.length === 0 && (
                  <p className="p-2 text-xs text-muted-foreground">No hay bancos activos en el catálogo.</p>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{draft.bancosAsociados.length} banco(s) seleccionado(s).</p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Checkbox
              id="metodo-pago-activo"
              checked={draft.estado}
              onCheckedChange={(c) => setDraft((p) => ({ ...p, estado: c === true }))}
            />
            <Label htmlFor="metodo-pago-activo" className="font-normal cursor-pointer">Activo</Label>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" className={reglasContablesUi.btnPrimary} onClick={() => void guardar()} disabled={submitting || saving || bloqueo.soloLectura}>
            {esEdicion ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
