import { Plus, Pencil } from 'lucide-react';
import { type ComportamientoTipoReglaVenta, type TipoReglaVentaCatalogo, etiquetaComportamientoTipoReglaVenta } from '@/app/services/reglasVentasService';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useTipoReglaVentaFormSubmodal } from './hooks/useTipoReglaVentaFormSubmodal';
import AlcanceFormularioCampos from '@/app/presentation/components/common/AlcanceFormularioCampos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TIPOS_REGLA_VENTA } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: TipoReglaVentaCatalogo | null;
  onGuardada?: () => void;
};


export default function TipoReglaVentaFormSubmodal({
  open,
  onOpenChange,
  saving = false,
  registro = null,
  onGuardada,
}: Props): React.ReactElement {
  const {
    esEdicion,
    alcance,
    cambiarAlcance,
    guardarSoloAlcance,
    guardandoAlcance,
    bloqueo,
    draft,
    setDraft,
    submitting,
    guardar,
    cambiarApertura,
  } = useTipoReglaVentaFormSubmodal({ open, onOpenChange, registro, onGuardada });

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar tipo de regla' : 'Nuevo tipo de regla'}</DialogTitle>
          <DialogDescription>
            Solo define el comportamiento (limite de cantidad, % o monto fijo). El numero concreto se asigna
            en cada producto al marcar la regla de venta correspondiente.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-tiporeglaventaformsubmodal-1" tema="tipo de regla de venta" bloques={AYUDA_TIPOS_REGLA_VENTA} />
        <BloqueoFormularioAviso estado={bloqueo} />
        <div className="space-y-3">
          {alcance.puedeParametrizar && <AlcanceFormularioCampos value={draft} opciones={alcance.opciones}
            tenantPredeterminado={registro?.tenantId || alcance.tenantId} loading={alcance.loading}
            error={alcance.error} disabled={submitting || saving || bloqueo.soloLectura}
            textoGuardarAlcance={esEdicion ? 'Guardar alcance de este tipo' : 'Guardar alcance de existentes y nuevos'}
            onChange={cambiarAlcance} onGuardarAlcance={guardarSoloAlcance} guardandoAlcance={guardandoAlcance} />}
          {!esEdicion ? (
            <div className="space-y-2">
              <Label htmlFor="trv-codigo">Codigo</Label>
              <Input
                id="trv-codigo"
                value={draft.codigo}
                onChange={(e) => setDraft((p) => ({ ...p, codigo: e.target.value.toUpperCase() }))}
                disabled={submitting || saving}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Codigo</Label>
              <Input value={draft.codigo} disabled />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="trv-nombre">Nombre</Label>
            <Input
              id="trv-nombre"
              value={draft.nombre}
              onChange={(e) => setDraft((p) => ({ ...p, nombre: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trv-descripcion">Descripcion</Label>
            <Input
              id="trv-descripcion"
              value={draft.descripcion}
              onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="trv-comportamiento">Comportamiento</Label>
            <select
              id="trv-comportamiento"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={draft.comportamiento}
              disabled={Boolean(registro?.esSistema)}
              onChange={(e) => setDraft((p) => ({
                ...p,
                comportamiento: e.target.value as ComportamientoTipoReglaVenta,
              }))}
            >
              <option value="LIMITE_CANTIDAD">{etiquetaComportamientoTipoReglaVenta('LIMITE_CANTIDAD')}</option>
              <option value="DESCUENTO_PORCENTAJE">{etiquetaComportamientoTipoReglaVenta('DESCUENTO_PORCENTAJE')}</option>
              <option value="DESCUENTO_FIJO">{etiquetaComportamientoTipoReglaVenta('DESCUENTO_FIJO')}</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="trv-orden">Orden</Label>
            <Input readOnly aria-description="Orden asignado automáticamente al guardar"
              id="trv-orden"
              type="number"
              min={0}
              value={draft.orden}
              onChange={(e) => setDraft((p) => ({ ...p, orden: e.target.value }))}
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="trv-estado"
              checked={draft.estado}
              onCheckedChange={(c) => setDraft((p) => ({ ...p, estado: c === true }))}
            />
            <Label htmlFor="trv-estado" className="font-normal cursor-pointer">Activo</Label>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" onClick={() => void guardar()} disabled={submitting || saving || guardandoAlcance || bloqueo.soloLectura}>
            {esEdicion ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
