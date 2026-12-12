import React from 'react';
import { Settings2 } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useGestionRutasToolbarParametrizacion,
  type GestionRutasToolbarMode,
  type GestionRutasToolbarParametrizacionProps,
} from './hooks/useGestionRutasToolbarParametrizacion';

export type { GestionRutasToolbarDraft, GestionRutasToolbarMode } from './hooks/useGestionRutasToolbarParametrizacion';

export function GestionRutasToolbarParametrizacion<TContext>(
  props: GestionRutasToolbarParametrizacionProps<TContext>,
): React.ReactElement {
  const { catalog = [], presets = [] } = props;
  const { open, setOpen, draft, selectedIds, currentLabel, openModal, setPreset, toggleAction, restoreTenant, applyDraft } =
    useGestionRutasToolbarParametrizacion(props);

  return (
    <>
      <Button type="button" variant="outline" className="gap-2" onClick={openModal}>
        <Settings2 className="h-4 w-4" />
        {currentLabel}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Parametrizar toolbar</DialogTitle>
            <DialogDescription>
              Define los botones visibles para este contexto.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Preset</Label>
              <Select value={draft.mode} onValueChange={(mode) => setPreset(mode as GestionRutasToolbarMode)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona preset" />
                </SelectTrigger>
                <SelectContent>
                  {presets.map((preset) => (
                    <SelectItem key={preset.mode} value={preset.mode}>
                      {preset.label}
                    </SelectItem>
                  ))}
                  <SelectItem value="personalizado">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {catalog.map((action) => (
                <label
                  key={action.id}
                  className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <Checkbox
                    checked={selectedIds.has(action.id)}
                    onCheckedChange={(checked) => toggleAction(action.id, checked === true)}
                  />
                  <span>{action.label}</span>
                </label>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={restoreTenant}>
              Restaurar tenant
            </Button>
            <Button type="button" onClick={applyDraft}>
              Aplicar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
