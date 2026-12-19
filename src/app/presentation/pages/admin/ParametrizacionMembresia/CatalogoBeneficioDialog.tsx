import { useState } from 'react';
import { Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCatalogoBeneficio } from '@/app/hooks/useCatalogoBeneficio';
import type { NombreCatalogoBeneficio } from '@/app/services/beneficioPipelineAService';
import AyudaSecciones from '@/app/presentation/components/common/AyudaSecciones';
import { AYUDA_CATALOGO_BENEFICIO } from './ayudaBeneficio';

const TEXTOS: Record<NombreCatalogoBeneficio, { boton: string; titulo: string; descripcion: string }> = {
  condiciones: { boton: 'Administrar condiciones', titulo: 'Condiciones de los referidos',
    descripcion: 'Catálogo de requisitos que puede exigir el beneficio. Solo admite los que el sistema sabe comprobar.' },
  efectos: { boton: 'Administrar efectos', titulo: 'Efectos del beneficio',
    descripcion: 'Catálogo de efectos que se pueden activar en el beneficio. Solo admite los que el sistema sabe aplicar.' },
};

/** Submodal con el CRUD de un catálogo del beneficio (condiciones o efectos). */
export default function CatalogoBeneficioDialog({ catalogo, disabled, onCambio }: {
  catalogo: NombreCatalogoBeneficio; disabled: boolean; onCambio: () => void;
}) {
  const textos = TEXTOS[catalogo];
  const [open, setOpen] = useState(false);
  const { datos, form, esNuevo, porEliminar, loading, busy, error, setPorEliminar, nuevo, editar, cancelar, cambiar, guardar, eliminar } =
    useCatalogoBeneficio(catalogo, open, onCambio);
  return <>
    <Button type="button" variant="outline" size="sm" className="gap-2" disabled={disabled} onClick={() => setOpen(true)}><Settings2 className="h-4 w-4" />{textos.boton}</Button>
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <DialogContent className="sm:max-w-lg max-h-[85dvh] overflow-y-auto" ayuda={<AyudaSecciones secciones={AYUDA_CATALOGO_BENEFICIO[catalogo]} />}>
        <DialogHeader><DialogTitle>{textos.titulo}</DialogTitle><DialogDescription>{textos.descripcion}</DialogDescription></DialogHeader>
        {loading ? <p role="status">Cargando...</p> : error ? <p role="alert">{error}</p> : <div className="space-y-3">
          <ul className="divide-y rounded-md border">
            {datos.elementos.map(elemento => <li key={elemento.codigo} className="p-3 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{elemento.label}</p>
                  <p className="text-xs text-muted-foreground">{elemento.codigo} · orden {elemento.orden} · {elemento.activo ? 'activo' : 'inactivo'}{elemento.enUso && ' · en uso'}</p>
                  {elemento.descripcion && <p className="text-xs text-muted-foreground">{elemento.descripcion}</p>}
                </div>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="sm" aria-label={`Editar ${elemento.label}`} disabled={busy} onClick={() => editar(elemento)}><Pencil className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="sm" aria-label={`Eliminar ${elemento.label}`} disabled={busy || elemento.enUso} onClick={() => setPorEliminar(elemento.codigo)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              {porEliminar === elemento.codigo && <div className="flex items-center gap-2 text-sm"><span>¿Eliminar este elemento?</span>
                <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => void eliminar(elemento.codigo)}>Sí, eliminar</Button>
                <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setPorEliminar(null)}>No</Button></div>}
            </li>)}
            {!datos.elementos.length && <li className="p-3 text-sm">El catálogo está vacío.</li>}
          </ul>
          {form ? <fieldset disabled={busy} className="space-y-3 rounded-md border p-3">
            <div className="space-y-1"><Label>Código</Label>{esNuevo
              ? <Select value={form.codigo} onValueChange={v => cambiar('codigo', v)}><SelectTrigger aria-label="Código"><SelectValue /></SelectTrigger><SelectContent>{datos.disponibles.map(codigo => <SelectItem key={codigo} value={codigo}>{codigo}</SelectItem>)}</SelectContent></Select>
              : <p className="text-sm">{form.codigo}</p>}</div>
            <div className="space-y-1"><Label htmlFor={`${catalogo}-label`}>Nombre</Label><Input id={`${catalogo}-label`} maxLength={120} value={form.label} onChange={e => cambiar('label', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor={`${catalogo}-descripcion`}>Descripción</Label><Input id={`${catalogo}-descripcion`} maxLength={500} value={form.descripcion} onChange={e => cambiar('descripcion', e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor={`${catalogo}-orden`}>Orden</Label><Input id={`${catalogo}-orden`} type="number" min={0} max={999} step={1} value={form.orden} onChange={e => cambiar('orden', Number(e.target.value))} /></div>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.activo} onCheckedChange={v => cambiar('activo', v === true)} />Activo</label>
            <div className="flex gap-2"><Button type="button" disabled={busy || !form.codigo || !form.label.trim()} onClick={() => void guardar()}>{busy ? 'Guardando...' : 'Guardar'}</Button><Button type="button" variant="outline" onClick={cancelar}>Cancelar</Button></div>
          </fieldset> : <div className="space-y-1">
            <Button type="button" variant="outline" className="gap-2" disabled={busy || !datos.disponibles.length} onClick={nuevo}><Plus className="h-4 w-4" />Agregar</Button>
            {!datos.disponibles.length && <p className="text-xs text-muted-foreground">Ya están en el catálogo todas las opciones que el sistema admite.</p>}
          </div>}
        </div>}
      </DialogContent>
    </Dialog>
  </>;
}
