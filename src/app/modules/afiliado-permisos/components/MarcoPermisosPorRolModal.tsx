import React, { useCallback, useMemo, useState } from 'react';
import { Eye, Loader2 } from 'lucide-react';
import type { AccionOption, Route } from '@/app/services/routesService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { getMarcoAfiliadoActivo } from '../api/marco.api';
import type { MarcoPermisosAfiliado, RolMarcoParametrizable } from '../types/marco.types';
import { toId } from '../utils/toId';

type Props = {
  roles: RolMarcoParametrizable[];
  rutas: Route[];
  acciones: AccionOption[];
};

type MarcoPorRol = { marco: MarcoPermisosAfiliado | null; error?: string };

export function MarcoPermisosPorRolModal({ roles, rutas, acciones }: Props): React.ReactElement {
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [marcos, setMarcos] = useState<Record<string, MarcoPorRol>>({});

  const rutaPorId = useMemo(() => new Map(rutas.map((r) => [toId(r), r])), [rutas]);
  const accionPorId = useMemo(() => new Map(acciones.map((a) => [toId(a), a])), [acciones]);

  const cargar = useCallback(async () => {
    setCargando(true);
    const resultados = await Promise.all(
      roles.map(async (rol): Promise<[string, MarcoPorRol]> => {
        try {
          const res = await getMarcoAfiliadoActivo(rol._id, false);
          return [rol._id, { marco: res?.marco ?? null }];
        } catch (err: unknown) {
          return [rol._id, { marco: null, error: err instanceof Error ? err.message : 'Error al consultar' }];
        }
      }),
    );
    setMarcos(Object.fromEntries(resultados));
    setCargando(false);
  }, [roles]);

  const alCambiar = (open: boolean) => {
    setAbierto(open);
    if (open) void cargar();
  };

  return (
    <Dialog open={abierto} onOpenChange={alCambiar}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" title="Ver vistas y acciones permitidas por cada rol">
          <Eye className="mr-2 h-4 w-4" />
          Ver permisos por rol
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] max-w-3xl gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="space-y-1 border-b border-border/50 px-6 py-5 pr-12">
          <DialogTitle>Permisos del techo por rol corporativo</DialogTitle>
          <DialogDescription>
            Vistas (pantallas) y acciones (métodos HTTP) del marco activo de cada rol. Si una API o pantalla no
            aparece aquí, el rol recibe «Acción no permitida por el marco de permisos afiliado».
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[calc(92vh-8rem)]">
          <div className="space-y-4 px-6 py-5">
            {cargando && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Consultando marcos…
              </div>
            )}
            {!cargando && roles.length === 0 && (
              <p className="text-sm text-muted-foreground">No hay roles corporativos parametrizables.</p>
            )}
            {!cargando &&
              roles.map((rol) => {
                const { marco, error } = marcos[rol._id] ?? { marco: null };
                const vistas = (marco?.vistas ?? []).map((id) => rutaPorId.get(id) ?? null);
                const accionesRol = (marco?.acciones ?? []).map((id) => accionPorId.get(id) ?? null);
                return (
                  <section key={rol._id} className="rounded-xl border border-border/60">
                    <header className="flex flex-wrap items-center gap-2 border-b border-border/50 bg-muted/30 px-4 py-3">
                      <p className="text-sm font-semibold">{rol.rol}</p>
                      <code className="rounded bg-muted px-1 text-[11px]">{rol.codigo}</code>
                      {marco ? (
                        <>
                          <Badge variant="secondary">seq {marco.seq ?? '—'}</Badge>
                          <Badge variant="outline">{vistas.length} vistas</Badge>
                          <Badge variant="outline">{accionesRol.length} acciones</Badge>
                        </>
                      ) : (
                        <Badge variant="destructive">{error ? 'Error' : 'Sin techo'}</Badge>
                      )}
                    </header>
                    {error && <p className="px-4 py-3 text-xs text-destructive">{error}</p>}
                    {marco && (
                      <div className="grid gap-4 p-4 md:grid-cols-2">
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Vistas</p>
                          {vistas.length === 0 ? (
                            <p className="text-xs text-muted-foreground">Ninguna.</p>
                          ) : (
                            <ul className="space-y-1">
                              {vistas.map((ruta, i) => (
                                <li key={`${marco.vistas?.[i]}`} className="text-xs">
                                  <span className="font-medium">{ruta?.name ?? 'Vista desconocida'}</span>
                                  <span className="block font-mono text-[11px] text-muted-foreground">
                                    {ruta?.path ?? marco.vistas?.[i]}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Acciones</p>
                          {accionesRol.length === 0 ? (
                            <p className="text-xs text-muted-foreground">Ninguna.</p>
                          ) : (
                            <ul className="space-y-1">
                              {accionesRol.map((accion, i) => (
                                <li key={`${marco.acciones?.[i]}`} className="text-xs">
                                  <Badge variant="outline" className="mr-2 font-mono">
                                    {accion?.method ?? '?'}
                                  </Badge>
                                  {accion?.etiquetas ?? marco.acciones?.[i]}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
