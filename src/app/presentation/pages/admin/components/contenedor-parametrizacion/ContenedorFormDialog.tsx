import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorFormDialog); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorFormDialog({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { handleContenedorField, guardarContenedor, opcionesParent, dominios, guardandoContenedor, dialogContenedor, setDialogContenedor, editandoContenedor, formContenedor, setSlugManual } = estado;
  return (
      <Dialog open={dialogContenedor} onOpenChange={setDialogContenedor}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editandoContenedor ? 'Editar contenedor' : 'Nuevo contenedor'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Nombre <span className="text-destructive">*</span></Label>
              <Input
                placeholder="Ej. Producción Principal"
                value={formContenedor.nombre}
                onChange={(e) => handleContenedorField('nombre', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input
                placeholder="produccion-principal"
                value={formContenedor.slug}
                onChange={(e) => { setSlugManual(true); handleContenedorField('slug', e.target.value); }}
              />
              <p className="text-xs text-muted-foreground">Auto-generado desde el nombre. Editable.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Dominio API <span className="text-destructive">*</span></Label>
              <Select value={formContenedor.apisDominiosId} onValueChange={(v) => handleContenedorField('apisDominiosId', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un dominio…" />
                </SelectTrigger>
                <SelectContent>
                  {dominios.filter((d) => d.estadoDominio).map((d) => {
                    const id = d.iud || d._id || '';
                    return (
                      <SelectItem key={id} value={id}>
                        {d.dominio}
                        {d.etiquetas && <span className="text-xs text-muted-foreground ml-2">— {d.etiquetas}</span>}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            {!editandoContenedor && (
              <div className="space-y-1.5">
                <Label>Contenedor padre (opcional)</Label>
                <Select
                  value={formContenedor.parentContenedorId || '__ninguno__'}
                  onValueChange={(v) => handleContenedorField('parentContenedorId', v === '__ninguno__' ? '' : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Raíz (sin padre)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ninguno__">— Raíz (sin padre)</SelectItem>
                    {opcionesParent.map((c) => (
                      <SelectItem key={c.iud} value={c.iud}>
                        {'  '.repeat(c.nivel - 1)}{c.nivel > 1 ? '└ ' : ''}{c.displayLabel || c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>URL Frontend</Label>
              <Input
                type="url"
                placeholder="https://app.example.com"
                value={formContenedor.dominioFrontend}
                onChange={(e) => handleContenedorField('dominioFrontend', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Descripción</Label>
              <Textarea
                rows={3}
                placeholder="Propósito del contenedor…"
                value={formContenedor.descripcion}
                onChange={(e) => handleContenedorField('descripcion', e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogContenedor(false)} disabled={guardandoContenedor}>
              Cancelar
            </Button>
            <Button onClick={guardarContenedor} disabled={guardandoContenedor} className="bg-primary hover:bg-primary text-button-foreground">
              {guardandoContenedor
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Guardando…</>
                : editandoContenedor ? 'Guardar cambios' : 'Crear contenedor'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
