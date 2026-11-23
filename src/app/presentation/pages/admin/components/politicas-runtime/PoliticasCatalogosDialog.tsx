import { BookOpen, Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CATALOGO_POLITICAS, CATALOGO_TIPOS, CATALOGO_EFECTOS, CATALOGO_DOMINIOS, CATALOGO_APIS_DOMINIOS, politicaId } from '../../hooks/politicasRuntimePanelTipos';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasCatalogosDialog); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasCatalogosDialog({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { catalogoTiposBD, catalogoEfectosBD, referenciaOptions, abrirCatalogoTipoEfecto, aplicarApisDominioDesdeCatalogo, editarPolitica, aplicarReferenciaDesdeCatalogo, politicas, opcionesRuntime, catalogosOpen, setCatalogosOpen, catalogoActivo, setCatalogoActivo } = estado;
  return (
      <Dialog open={catalogosOpen} onOpenChange={setCatalogosOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Catálogos dinámicos de políticas</DialogTitle>
            <DialogDescription>
              Selecciona un catálogo para ver sus registros. En políticas runtime puedes cargar un registro para editarlo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Catálogo</Label>
              <Select value={catalogoActivo} onValueChange={setCatalogoActivo}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona catálogo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CATALOGO_POLITICAS}>Políticas runtime</SelectItem>
                  <SelectItem value={CATALOGO_TIPOS}>Tipos</SelectItem>
                  <SelectItem value={CATALOGO_EFECTOS}>Efectos</SelectItem>
                  <SelectItem value={CATALOGO_DOMINIOS}>Dominios política</SelectItem>
                  <SelectItem value={CATALOGO_APIS_DOMINIOS}>apisDominios</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {catalogoActivo === CATALOGO_POLITICAS ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Registros de políticas runtime</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {politicas.map((p) => (
                    <div key={`${p.codigo}-${politicaId(p) || 'global'}`} className="rounded border p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono font-medium">{p.codigo}</p>
                          <p className="text-muted-foreground">{p.dominio} · {p.tipo} · {p.efecto}</p>
                          <p className="mt-1">Roles: {(p.condiciones?.roles ?? []).join(', ') || '—'}</p>
                        </div>
                        <Button type="button" size="sm" variant="outline" onClick={() => editarPolitica(p)}>
                          <Pencil className="mr-1 h-3 w-3" />
                          Editar
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            {catalogoActivo === CATALOGO_TIPOS ? (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Registros de tipos</CardTitle>
                  <Button type="button" size="sm" variant="outline" onClick={() => abrirCatalogoTipoEfecto('TIPOS')}>
                    <BookOpen className="mr-1 h-3 w-3" />
                    Administrar tipos
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2">
                  {catalogoTiposBD.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sin registros en BD. Abre el administrador de tipos.</p>
                  ) : null}
                  {catalogoTiposBD.slice(0, 8).map((item) => (
                    <div key={item.valor} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                      <Badge variant="outline">{item.valor}</Badge>
                      <span className="truncate text-muted-foreground">{item.label || item.descripcion || '—'}</span>
                    </div>
                  ))}
                  {catalogoTiposBD.length > 8 ? (
                    <p className="text-[11px] text-muted-foreground">+{catalogoTiposBD.length - 8} más en el administrador.</p>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            {catalogoActivo === CATALOGO_EFECTOS ? (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Registros de efectos</CardTitle>
                  <Button type="button" size="sm" variant="outline" onClick={() => abrirCatalogoTipoEfecto('EFECTOS')}>
                    <BookOpen className="mr-1 h-3 w-3" />
                    Administrar efectos
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2">
                  {catalogoEfectosBD.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sin registros en BD. Abre el administrador de efectos.</p>
                  ) : null}
                  {catalogoEfectosBD.slice(0, 8).map((item) => (
                    <div key={item.valor} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                      <Badge variant="outline">{item.valor}</Badge>
                      <span className="truncate text-muted-foreground">{item.label || item.comportamiento || '—'}</span>
                    </div>
                  ))}
                  {catalogoEfectosBD.length > 8 ? (
                    <p className="text-[11px] text-muted-foreground">+{catalogoEfectosBD.length - 8} más en el administrador.</p>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            {catalogoActivo === CATALOGO_DOMINIOS ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Registros de dominios política</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {referenciaOptions.map((item) => (
                    <div key={item} className="flex items-center justify-between rounded border p-2 text-xs">
                      <Badge variant="secondary">{item}</Badge>
                      <Button type="button" size="sm" variant="outline" onClick={() => aplicarReferenciaDesdeCatalogo(item)}>
                        <Plus className="mr-1 h-3 w-3" />
                        Usar
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            {catalogoActivo === CATALOGO_APIS_DOMINIOS ? (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Registros de apisDominios</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 md:grid-cols-2">
                  {(opcionesRuntime?.apisDominios ?? []).map((dominio) => (
                    <div key={dominio.id} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium">{dominio.etiquetas || dominio.dominio || dominio.id}</p>
                        <p className="text-muted-foreground">{dominio.dominio}</p>
                        <p className="mt-1">Referencia: {dominio.bypassDominios?.join(', ') || '—'}</p>
                      </div>
                      <Button type="button" size="sm" variant="outline" onClick={() => aplicarApisDominioDesdeCatalogo(dominio.id)}>
                        <Plus className="mr-1 h-3 w-3" />
                        Usar
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
  );
}
