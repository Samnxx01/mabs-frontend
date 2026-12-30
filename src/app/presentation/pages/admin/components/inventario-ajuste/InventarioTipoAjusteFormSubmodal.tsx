import { Pencil, Plus } from 'lucide-react';
import type { InventarioTipoAjuste } from '@/app/services/inventarioService';
import { useTipoAjusteForm } from '@/app/hooks/inventario/useTipoAjusteForm';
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
import InventarioCodigoPresetField from './InventarioCodigoPresetField';
import InventarioDireccionAjusteSelect from './InventarioDireccionAjusteSelect';
import { CODIGOS_TIPO_AJUSTE_PRESET } from './inventarioAjusteCatalogConstants';
import { catalogoAjusteUi } from './inventarioAjusteCatalogStyles';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TIPO_AJUSTE_FORM } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

type InventarioTipoAjusteFormSubmodalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: InventarioTipoAjuste | null;
  onGuardado?: () => void;
};

/**
 * Capas y carga:
 * - Carga: directa (import estático) desde el selector y el diálogo de tipos de ajuste.
 * - Componente → hook (hooks/inventario/useTipoAjusteForm) → service (services/inventarioService#crearTipoAjuste, #actualizarTipoAjuste) → cliente HTTP único (services/api).
 * - Peticiones: ninguna al abrir (salvo el bloqueo de edición); POST o PUT al guardar.
 * - Recarga: NO EXISTE; avisa al padre con onGuardado.
 */
export default function InventarioTipoAjusteFormSubmodal({
  open,
  onOpenChange,
  saving = false,
  registro = null,
  onGuardado,
}: InventarioTipoAjusteFormSubmodalProps): React.ReactElement {
  const { esEdicion, bloqueo, draft, setDraft, submitting, guardar, handleOpenChange } = useTipoAjusteForm({ open, onOpenChange, registro, onGuardado });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={catalogoAjusteUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>{esEdicion ? 'Editar tipo de ajuste' : 'Registrar tipo de ajuste'}</DialogTitle>
          <DialogDescription className={catalogoAjusteUi.description}>
            {esEdicion
              ? 'El código no se modifica. Puedes cambiar nombre, dirección, descripción y estado.'
              : 'Elige un código predefinido o regístralo manualmente. La dirección es fija en catálogo (entrada/salida).'}
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventariotipoajusteformsubmodal-1" tema="tipo de ajuste" bloques={AYUDA_TIPO_AJUSTE_FORM} />
        <BloqueoFormularioAviso estado={bloqueo} />

        <div className={catalogoAjusteUi.section}>
          <InventarioCodigoPresetField
            value={draft.codigo}
            onChange={(codigo) => setDraft((prev) => ({ ...prev, codigo }))}
            presets={CODIGOS_TIPO_AJUSTE_PRESET}
            disabled={submitting || saving || esEdicion}
            onPresetPick={(preset) => setDraft((prev) => ({
              ...prev,
              codigo: preset.codigo,
              nombre: preset.nombre,
              direccion: preset.direccion,
            }))}
          />
          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input
              className={catalogoAjusteUi.input}
              value={draft.nombre}
              onChange={(event) => setDraft((prev) => ({ ...prev, nombre: event.target.value }))}
              placeholder="Merma por vencimiento"
            />
          </div>
          <InventarioDireccionAjusteSelect
            value={draft.direccion}
            onChange={(direccion) => setDraft((prev) => ({ ...prev, direccion }))}
            disabled={submitting || saving}
          />
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Input
              className={catalogoAjusteUi.input}
              value={draft.descripcion}
              onChange={(event) => setDraft((prev) => ({ ...prev, descripcion: event.target.value }))}
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="tipo-ajuste-activo"
              checked={draft.estado}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, estado: checked === true }))}
              disabled={submitting || saving}
            />
            <Label htmlFor="tipo-ajuste-activo" className="cursor-pointer font-normal">
              Activo en catálogo
            </Label>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="button"
            className={catalogoAjusteUi.btnPrimary}
            onClick={() => void guardar()}
            disabled={saving || submitting || bloqueo.soloLectura}
          >
            {esEdicion ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
            {esEdicion ? 'Guardar cambios' : 'Guardar tipo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
