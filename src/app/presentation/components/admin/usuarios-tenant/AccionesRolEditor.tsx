import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiFetch } from '@/app/services/api';
import { encodePublicIdForPath, resolveEntityPublicId } from '@/app/utils/entityPublicId';

type TipoRol = 'roles' | 'rolesCorporativos' | 'rolesGlobales';
type Accion = { iud?: string; _id?: string; method: string; etiquetas?: string };

/** Un mismo editor para las tres colecciones; el servidor valida alcance y techo. */
export default function AccionesRolEditor({ tipo, rolId }: { tipo: TipoRol; rolId: string }) {
  const [open, setOpen] = useState(false);
  const [catalogo, setCatalogo] = useState<Accion[]>([]);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endpoint = `/api/seguridad/roles/${tipo}/${encodePublicIdForPath(rolId)}/acciones`;
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setLoading(true); setError('');
    apiFetch(endpoint, { method: 'GET' }).then((res: any) => {
      if (!vigente) return;
      setCatalogo(res.data.catalogo); setSeleccion(res.data.acciones);
    }).catch((err: Error) => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, endpoint]);
  async function guardar() {
    setLoading(true); setError('');
    try {
      await apiFetch(endpoint, { method: 'PUT', body: { acciones: seleccion } });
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
        <Button disabled={loading || !catalogo.length} onClick={() => void guardar()}>{loading ? 'Cargando...' : 'Guardar permisos'}</Button>
      </DialogContent>
    </Dialog>
  </>;
}
