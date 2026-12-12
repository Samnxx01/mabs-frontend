import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { TipoRolAcciones as TipoRol } from '@/app/services/rolesTenantService';
import { useAccionesRol } from './hooks/useAccionesRol';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';

/** Un mismo editor para las tres colecciones; el servidor valida alcance y techo. */
export default function AccionesRolEditor({ tipo, rolId }: { tipo: TipoRol; rolId: string }) {
  const { open, setOpen, catalogo, seleccion, loading, error, marcar, guardar } = useAccionesRol(tipo, rolId);
  return <>
    <Button size="sm" variant="outline" disabled={!rolId} onClick={() => setOpen(true)}>Permisos</Button>
    <Dialog open={open} onOpenChange={value => { if (!loading) setOpen(value); }}>
      <DialogContent><DialogHeader><DialogTitle>Acciones del rol</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">El tenant limita las acciones que este rol puede ejecutar. Sin acciones seleccionadas, el rol no puede operar en APIs privadas.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <fieldset disabled={loading} className="space-y-3 max-h-72 overflow-auto">
          {catalogo.map(accion => {
            const id = resolveEntityPublicId(accion);
            return <label key={id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={seleccion.includes(id)} onChange={event => marcar(id, event.target.checked)} />
              {accion.method} {accion.etiquetas}
            </label>;
          })}
        </fieldset>
        <Button disabled={loading || !catalogo.length} onClick={() => void guardar()}>{loading ? <Precarga variante="linea" mensaje="Cargando" /> : 'Guardar permisos'}</Button>
      </DialogContent>
    </Dialog>
  </>;
}
