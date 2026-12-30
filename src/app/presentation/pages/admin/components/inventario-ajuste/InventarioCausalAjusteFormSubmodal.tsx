import { Pencil, Plus } from 'lucide-react';
import type { InventarioCausalAjuste } from '@/app/services/inventarioService';
import { useCausalAjusteForm } from '@/app/hooks/inventario/useCausalAjusteForm';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { catalogoAjusteUi } from './inventarioAjusteCatalogStyles';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_CAUSAL_AJUSTE_FORM } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

type InventarioCausalAjusteFormSubmodalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: InventarioCausalAjuste | null;
  onGuardada?: () => void;
};

/**
 * Capas y carga:
 * - Carga: directa (import estático) desde el selector y el diálogo de causales.
 * - Componente → hook (hooks/inventario/useCausalAjusteForm) → service (services/inventarioService#listarTiposMovimientoAdmin, #crearCausalAjuste, #actualizarCausalAjuste) → cliente HTTP único (services/api).
 * - Peticiones: GET /api/inventario/tipos-movimiento/admin cada vez que se abre; POST o PUT al guardar.
 * - Recarga: NO EXISTE; avisa al padre con onGuardada.
 */
export default function InventarioCausalAjusteFormSubmodal({
  open,
  onOpenChange,
  saving = false,
  registro = null,
  onGuardada,
}: InventarioCausalAjusteFormSubmodalProps): React.ReactElement {
  const { esEdicion, bloqueo, draft, setDraft, submitting, tiposMovimiento, guardar, handleOpenChange } = useCausalAjusteForm({ open, onOpenChange, registro, onGuardada });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={`${catalogoAjusteUi.dialogContentSm} w-[calc(100vw-1rem)] max-h-[92dvh] overflow-y-auto bg-card p-4 text-card-foreground sm:w-[calc(100%-2rem)] sm:p-6`}>
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar causal de ajuste' : 'Registrar causal de ajuste'}</DialogTitle>
          <DialogDescription className={catalogoAjusteUi.description}>
            {esEdicion
              ? 'El código no se modifica. Puedes cambiar nombre, descripción y estado.'
              : 'Registra una causal dinámica y relaciónala con un tipo de movimiento activo.'}
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventariocausalajusteformsubmodal-1" tema="causal de ajuste" bloques={AYUDA_CAUSAL_AJUSTE_FORM} />
        <BloqueoFormularioAviso estado={bloqueo} />

        <div className={`${catalogoAjusteUi.section} p-3 sm:p-4`}>
          <div className="space-y-2">
            <Label htmlFor="causal-ajuste-codigo">Código *</Label>
            <Input
              id="causal-ajuste-codigo"
              className={catalogoAjusteUi.input}
              value={draft.codigo}
              onChange={(event) => setDraft((prev) => ({
                ...prev,
                codigo: event.target.value.toUpperCase().replace(/\s+/g, '_'),
              }))}
              placeholder="Ej. AJUSTE_CALIDAD"
              disabled={submitting || saving || esEdicion}
            />
          </div>
          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input
              className={catalogoAjusteUi.input}
              value={draft.nombre}
              onChange={(event) => setDraft((prev) => ({ ...prev, nombre: event.target.value }))}
              placeholder="Merma por vencimiento"
            />
          </div>
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Input
              className={catalogoAjusteUi.input}
              value={draft.descripcion}
              onChange={(event) => setDraft((prev) => ({ ...prev, descripcion: event.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Tipo de movimiento relacionado *</Label>
            <Select
              value={draft.tipoMovimientoId}
              onValueChange={(tipoMovimientoId) => setDraft((prev) => ({ ...prev, tipoMovimientoId }))}
              disabled={submitting || saving}
            >
              <SelectTrigger className={catalogoAjusteUi.input}>
                <SelectValue placeholder="Selecciona un tipo de movimiento" />
              </SelectTrigger>
              <SelectContent>
                {tiposMovimiento.map((tipo) => {
                  const id = String(tipo.iud || tipo._id || '');
                  return id ? (
                    <SelectItem key={id} value={id}>
                      {tipo.codigo} · {tipo.nombre} ({tipo.naturaleza})
                    </SelectItem>
                  ) : null;
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="causal-ajuste-activa"
              checked={draft.estado}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, estado: checked === true }))}
              disabled={submitting || saving}
            />
            <Label htmlFor="causal-ajuste-activa" className="cursor-pointer font-normal">
              Activa en catálogo
            </Label>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button className="w-full sm:w-auto" type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="button"
            className={`w-full sm:w-auto ${catalogoAjusteUi.btnPrimary}`}
            onClick={() => void guardar()}
            disabled={saving || submitting || bloqueo.soloLectura}
          >
            {esEdicion ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            {esEdicion ? 'Guardar cambios' : 'Guardar causal'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
