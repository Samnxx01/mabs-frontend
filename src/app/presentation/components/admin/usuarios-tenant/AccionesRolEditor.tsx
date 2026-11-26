import Precarga from '@/app/presentation/components/common/Precarga';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  guardarAccionesRol,
  obtenerAccionesRol,
  type AccionRolCatalogo as Accion,
  type TipoRolAcciones as TipoRol,
} from '@/app/services/rolesTenantService';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';

/** Un mismo editor para las tres colecciones; el servidor valida alcance y techo. */
export default function AccionesRolEditor({ tipo, rolId }: { tipo: TipoRol; rolId: string }) {
  const [open, setOpen] = useState(false);
  const [catalogo, setCatalogo] = useState<Accion[]>([]);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setLoading(true); setError('');
    obtenerAccionesRol(tipo, rolId).then((res) => {
      if (!vigente) return;
      setCatalogo(res.catalogo); setSeleccion(res.acciones);
    }).catch((err: Error) => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, tipo, rolId]);
  async function guardar() {
    setLoading(true); setError('');
    try {
      await guardarAccionesRol(tipo, rolId, seleccion);
      setOpen(false);
      window.dispatchEvent(new Event('mabs:permisos-actualizados'));
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudieron guardar las acciones.'); }
    finally { setLoading(false); }
  }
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
              <input type="checkbox" checked={seleccion.includes(id)} onChange={event => setSeleccion(prev =>
                event.target.checked ? [...prev, id] : prev.filter(value => value !== id))} />
              {accion.method} {accion.etiquetas}
            </label>;
          })}
        </fieldset>
        <Button disabled={loading || !catalogo.length} onClick={() => void guardar()}>{loading ? <Precarga variante="linea" mensaje="Cargando" /> : 'Guardar permisos'}</Button>
      </DialogContent>
    </Dialog>
  </>;
}
