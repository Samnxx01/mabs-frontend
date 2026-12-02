/**
 * Alcance de cada pestaña de la configuración de devoluciones: su ruta, roles y tenants, y la vinculación de sus APIs.
 * Los roles y tenants se editan con el editor de rutas existente (EditarRutaModal): no hay un modelo de permisos aparte.
 */
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAlcanceConfigDevolucion } from '@/app/hooks/compras/useAlcanceConfigDevolucion';
import EditarRutaModal from '@/app/presentation/pages/admin/components/EditarRutaModal';
import { BannerError, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import type { Route } from '@/app/services/routesService';

export default function ConfigDevolucionAlcance(): React.ReactElement {
  const a = useAlcanceConfigDevolucion();
  const [editando, setEditando] = useState<Route | null>(null);

  const vincular = async (path: string, componente: string) => {
    try {
      await a.vincular(path, componente);
      toast.success(`APIs de ${componente} vinculadas.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudieron vincular las APIs.');
    }
  };

  if (a.cargando) return <SkeletonFilas />;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Alcance por rol y tenant</h2>
        <p className="text-sm text-muted-foreground">Cada pestaña es una vista propia. Regístrela, asigne sus roles y tenants y vincule sus APIs.</p>
      </div>
      <BannerError mensaje={a.error} onReintentar={() => void a.recargar()} />
      <ul className="divide-y rounded-md border">
        {a.filas.map((f) => {
          const ruta = f.ruta;
          return (
            <li key={f.componente} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{f.titulo}</p>
                <p className="break-all font-mono text-xs text-muted-foreground">componente: {f.componente}</p>
                <p className="break-all font-mono text-xs text-muted-foreground">path: {ruta ? ruta.path : `(sugerido) ${f.pathSugerido}`}</p>
                {ruta ? <p className="text-xs text-muted-foreground">{f.resumen}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {f.repetidas ? <Badge variant="destructive">Componente repetido en {f.repetidas} rutas</Badge> : null}
                {!ruta && !f.repetidas ? <Badge variant="outline">Sin registrar</Badge> : null}
                {ruta ? <Badge variant={ruta.estadoRuta ? 'default' : 'secondary'}>{ruta.estadoRuta ? 'Activa' : 'Inactiva'}</Badge> : null}
                <Button size="sm" variant="outline" disabled={!ruta} onClick={() => ruta && setEditando(ruta)}>Roles y tenants</Button>
                <Button size="sm" disabled={!ruta || a.vinculando !== null} onClick={() => ruta && void vincular(ruta.path, f.componente)}>
                  {a.vinculando === f.componente ? 'Vinculando…' : 'Vincular APIs'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {editando ? <EditarRutaModal ruta={editando} rutas={a.rutas} onClose={() => setEditando(null)} onUpdated={() => { setEditando(null); void a.recargar(); }} /> : null}
    </div>
  );
}
