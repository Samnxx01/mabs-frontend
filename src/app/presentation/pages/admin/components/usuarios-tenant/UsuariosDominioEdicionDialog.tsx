import { Loader2, Edit, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BYPASS_DOMINIOS_OPCIONES } from '@/app/hooks/useDominiosTenant';
import type { UsuariosTenantEstado } from '@/app/presentation/pages/admin/hooks/useUsuariosTenant';

/** Sección de usuarios del tenant (UsuariosDominioEdicionDialog); solo pinta con el ctx que le entrega `useUsuariosTenant`. */
export function UsuariosDominioEdicionDialog({ ctx }: { ctx: UsuariosTenantEstado }): React.ReactElement {
  const { dominioEditOpen, setDominioEditOpen, dominioEditForm, setDominioEditForm, guardandoDominioEdit, toggleBypassDominioEdit, seleccionarTodosBypassEdit, limpiarBypassEdit, handleGuardarDominioEdit } = ctx;
  return (
      <Dialog open={dominioEditOpen} onOpenChange={setDominioEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-md bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-primary" /> Editar dominio
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="edit-dom-etiquetas">Etiqueta</Label>
              <Input
                id="edit-dom-etiquetas"
                value={dominioEditForm.etiquetas}
                onChange={(e) => setDominioEditForm((f) => ({ ...f, etiquetas: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-dom-proovedor">Proveedor</Label>
              <Input
                id="edit-dom-proovedor"
                value={dominioEditForm.proovedor}
                onChange={(e) => setDominioEditForm((f) => ({ ...f, proovedor: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-dom-url">Valor del dominio</Label>
              <Input
                id="edit-dom-url"
                value={dominioEditForm.dominio}
                onChange={(e) => setDominioEditForm((f) => ({ ...f, dominio: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">Puedes poner varios separados por coma.</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Dominios bypass (políticas runtime)</Label>
                <div className="flex gap-1">
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={seleccionarTodosBypassEdit}>
                    Todos
                  </Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={limpiarBypassEdit}>
                    Ninguno
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BYPASS_DOMINIOS_OPCIONES.map((opcion) => {
                  const activa = dominioEditForm.bypassDominios.includes(opcion);
                  return (
                    <Button
                      key={opcion}
                      type="button"
                      size="sm"
                      variant={activa ? 'default' : 'outline'}
                      className="h-7 text-xs"
                      onClick={() => toggleBypassDominioEdit(opcion)}
                    >
                      {opcion}
                    </Button>
                  );
                })}
              </div>
              {dominioEditForm.bypassDominios.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {dominioEditForm.bypassDominios.map((dominioBypass) => (
                    <Badge key={dominioBypass} variant="secondary" className="gap-1 pr-1 text-xs">
                      {dominioBypass}
                      <button
                        type="button"
                        className="rounded-full p-0.5 hover:bg-muted"
                        aria-label={`Quitar ${dominioBypass}`}
                        onClick={() => toggleBypassDominioEdit(dominioBypass)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Vacío = el motor infiere todos los dominios al evaluar políticas.
                </p>
              )}
            </div>
            <Button className="w-full" disabled={guardandoDominioEdit} onClick={() => void handleGuardarDominioEdit()}>
              {guardandoDominioEdit
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
                : 'Guardar cambios'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
  );
}
