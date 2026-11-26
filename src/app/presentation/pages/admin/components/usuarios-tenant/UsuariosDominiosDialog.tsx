import { RefreshCw, Globe, Plus, Loader2, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { bypassDominiosExplicitos, inferirBypassDominiosDominio } from '@/app/hooks/useDominiosTenant';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import type { UsuariosTenantEstado } from '@/app/presentation/pages/admin/hooks/useUsuariosTenant';

/** Sección de usuarios del tenant (UsuariosDominiosDialog); solo pinta con el ctx que le entrega `useUsuariosTenant`. */
export function UsuariosDominiosDialog({ ctx }: { ctx: UsuariosTenantEstado }): React.ReactElement {
  const { modalDominios, setModalDominios, dominioForm, setDominioForm, creandoDominio, dominiosList, cargandoDominios, mostrarDesactivados, setMostrarDesactivados, sincronizandoId, eliminandoId, listarDominios, handleEliminarDominio, handleActivarDominio, handleSincronizarDominio, handleCrearDominio, abrirEditarDominio } = ctx;
  return (
      <Dialog open={modalDominios} onOpenChange={setModalDominios}>
        <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-lg bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" /> Dominios registrados
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5">
            {/* Formulario */}
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <p className="text-sm font-semibold">Registrar nuevo dominio</p>
              <div className="space-y-1">
                <Label htmlFor="dom-etiquetas">Etiqueta</Label>
                <Input
                  id="dom-etiquetas"
                  placeholder="Ej: Producción principal"
                  value={dominioForm.etiquetas}
                  onChange={(e) => setDominioForm((f) => ({ ...f, etiquetas: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="dom-proovedor">Proveedor</Label>
                <Input
                  id="dom-proovedor"
                  placeholder="Ej: Vercel, AWS, DigitalOcean"
                  value={dominioForm.proovedor}
                  onChange={(e) => setDominioForm((f) => ({ ...f, proovedor: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="dom-url">URL del dominio</Label>
                <Input
                  id="dom-url"
                  placeholder="Ej: https://midominio.com"
                  value={dominioForm.dominio}
                  onChange={(e) => setDominioForm((f) => ({ ...f, dominio: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">Puedes poner varios separados por coma.</p>
              </div>
              <Button onClick={handleCrearDominio} disabled={creandoDominio} className="w-full">
                {creandoDominio
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creando...</>
                  : <><Plus className="mr-2 h-4 w-4" /> Crear dominio</>}
              </Button>
            </div>
            {/* Lista */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Dominios existentes</p>
                <div className="flex items-center gap-1">
                  <Button
                    variant={mostrarDesactivados ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      const next = !mostrarDesactivados;
                      setMostrarDesactivados(next);
                      listarDominios(next);
                    }}
                  >
                    {mostrarDesactivados ? 'Ver activos' : 'Ver inactivos'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => listarDominios(mostrarDesactivados)} disabled={cargandoDominios}>
                    {cargandoDominios ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
              {cargandoDominios ? (
                <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : dominiosList.length === 0 ? (
                <p className="text-sm text-muted-foreground py-3 text-center">
                  {mostrarDesactivados ? 'Sin dominios inactivos.' : 'Sin dominios activos.'}
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-auto pr-1">
                  {dominiosList.map((d: any, i: number) => {
                    const id = resolveEntityPublicId(d) || String(i);
                    const activo = d?.estadoDominio !== false;
                    const explicitos = bypassDominiosExplicitos(d);
                    const bypassVisibles = explicitos.length ? explicitos : inferirBypassDominiosDominio(d);
                    const bypassInferidos = explicitos.length === 0;
                    return (
                      <div key={id} className="rounded-lg border border-border bg-background/70 p-3 space-y-1.5 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-sm font-medium">{String(d?.etiquetas || '-')}</p>
                            <div className="flex flex-wrap gap-1">
                              {bypassVisibles.map((dominioBypass) => (
                                <Badge
                                  key={dominioBypass}
                                  variant={bypassInferidos ? 'outline' : 'secondary'}
                                  className="text-[10px] font-normal"
                                  title={bypassInferidos ? 'Dominios inferidos (sin bypassDominios en BD)' : 'Dominios bypass parametrizados'}
                                >
                                  {dominioBypass}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Badge variant={activo ? 'outline' : 'destructive'} className="text-xs">
                              {activo ? 'Activo' : 'Inactivo'}
                            </Badge>
                            {!activo && (
                            <Button size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => handleActivarDominio(d)}>
                              Activar
                            </Button>
                            )}
                            {activo && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-xs"
                              onClick={() => abrirEditarDominio(d)}
                              aria-label="Editar dominio"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            )}
                            {activo && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-xs"
                              disabled={sincronizandoId === id}
                              onClick={() => handleSincronizarDominio(id)}
                            >
                              {sincronizandoId === id
                                ? <Loader2 className="h-3 w-3 animate-spin" />
                                : <RefreshCw className="h-3 w-3" />}
                            </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                              disabled={eliminandoId === id || !activo}
                              onClick={() => handleEliminarDominio(d)}
                            >
                              {eliminandoId === id
                                ? <Loader2 className="h-3 w-3 animate-spin" />
                                : <Trash2 className="h-3 w-3" />}
                            </Button>
                          </div>
                        </div>
                        <p className="text-xs font-mono text-muted-foreground break-all">{String(d?.dominio || '-')}</p>
                        <p className="text-xs text-muted-foreground">Proveedor: {String(d?.proovedor || '-')}</p>
                        {bypassInferidos ? (
                          <p className="text-[10px] text-muted-foreground">
                            Sin bypassDominios guardados — se infieren todos. Usa Editar para acotar.
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
  );
}
