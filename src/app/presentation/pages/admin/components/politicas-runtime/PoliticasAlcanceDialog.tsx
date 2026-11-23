import { Loader2, RefreshCw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasAlcanceDialog); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasAlcanceDialog({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement {
  const { tenantsScope, tenantGlobalesFiltradosDraft, tenantCorporativosFiltradosDraft, usuariosFiltradosScopeDraft, refrescarOpcionesScope, toggleScopeDraft, marcarTodosScopeDraft, limpiarScopeDraft, aplicarScopeParam, scopeParamOpen, setScopeParamOpen, scopeRefreshing, scopeDraftSa, setScopeDraftSa, scopeDraftTg, setScopeDraftTg, scopeDraftTc, setScopeDraftTc, scopeDraftUsuarios, setScopeDraftUsuarios } = estado;
  return (
      <Dialog open={scopeParamOpen} onOpenChange={setScopeParamOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Parametrizar alcance</DialogTitle>
            <DialogDescription>
              Marca uno o varios tenants SA, TG y TC. Luego elige usuarios dentro de ese alcance (opcional).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Tenant SuperAdmin (SA)</Label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => marcarTodosScopeDraft(
                      tenantsScope.tenantSuperAdmins.map((t) => t.id),
                      setScopeDraftSa,
                    )}
                  >
                    Todos
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => limpiarScopeDraft(setScopeDraftSa)}
                  >
                    Ninguno
                  </Button>
                </div>
              </div>
              <ScrollArea className="h-44 rounded border p-2">
                <div className="space-y-2">
                  {tenantsScope.tenantSuperAdmins.map((t) => (
                    <label key={t.id} className="flex cursor-pointer items-start gap-2 text-xs">
                      <Checkbox
                        checked={Boolean(scopeDraftSa[t.id])}
                        onCheckedChange={(checked) => toggleScopeDraft(setScopeDraftSa, t.id, checked === true)}
                      />
                      <span>{t.label}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Tenant global (TG)</Label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => marcarTodosScopeDraft(
                      tenantGlobalesFiltradosDraft.map((t) => t.id),
                      setScopeDraftTg,
                    )}
                  >
                    Todos
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => limpiarScopeDraft(setScopeDraftTg)}
                  >
                    Ninguno
                  </Button>
                </div>
              </div>
              <ScrollArea className="h-44 rounded border p-2">
                <div className="space-y-2">
                  {tenantGlobalesFiltradosDraft.map((t) => (
                    <label key={t.id} className="flex cursor-pointer items-start gap-2 text-xs">
                      <Checkbox
                        checked={Boolean(scopeDraftTg[t.id])}
                        onCheckedChange={(checked) => toggleScopeDraft(setScopeDraftTg, t.id, checked === true)}
                      />
                      <span>{t.label}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Tenant corporativo (TC)</Label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => marcarTodosScopeDraft(
                      tenantCorporativosFiltradosDraft.map((t) => t.id),
                      setScopeDraftTc,
                    )}
                  >
                    Todos
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[10px]"
                    onClick={() => limpiarScopeDraft(setScopeDraftTc)}
                  >
                    Ninguno
                  </Button>
                </div>
              </div>
              <ScrollArea className="h-44 rounded border p-2">
                <div className="space-y-2">
                  {tenantCorporativosFiltradosDraft.map((t) => (
                    <label key={t.id} className="flex cursor-pointer items-start gap-2 text-xs">
                      <Checkbox
                        checked={Boolean(scopeDraftTc[t.id])}
                        onCheckedChange={(checked) => toggleScopeDraft(setScopeDraftTc, t.id, checked === true)}
                      />
                      <span className="line-clamp-2">{t.label}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">Usuarios en alcance</Label>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 px-2 text-[10px]"
                  disabled={scopeRefreshing}
                  onClick={() => void refrescarOpcionesScope()}
                >
                  {scopeRefreshing
                    ? <Loader2 className="h-3 w-3 animate-spin" />
                    : <RefreshCw className="h-3 w-3" />}
                  Refrescar usuarios
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[10px]"
                  disabled={!usuariosFiltradosScopeDraft.length}
                  onClick={() => marcarTodosScopeDraft(
                    usuariosFiltradosScopeDraft.map((u) => u.id),
                    setScopeDraftUsuarios,
                  )}
                >
                  Todos
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[10px]"
                  onClick={() => limpiarScopeDraft(setScopeDraftUsuarios)}
                >
                  Ninguno
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              La política solo aplica a los usuarios seleccionados dentro del alcance tenant. Sin usuarios seleccionados no se autoriza ninguno.
            </p>
            <ScrollArea className="h-48 rounded border p-2">
              <div className="space-y-2">
                {usuariosFiltradosScopeDraft.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Sin usuarios para el alcance marcado.</p>
                ) : null}
                {usuariosFiltradosScopeDraft.map((u) => (
                  <label key={u.id} className="flex cursor-pointer items-start gap-2 text-xs">
                    <Checkbox
                      checked={Boolean(scopeDraftUsuarios[u.id])}
                      onCheckedChange={(checked) => toggleScopeDraft(setScopeDraftUsuarios, u.id, checked === true)}
                    />
                    <span>
                      {u.label}
                      {u.rol ? <span className="text-muted-foreground"> · {u.rol}</span> : null}
                    </span>
                  </label>
                ))}
              </div>
            </ScrollArea>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setScopeParamOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={aplicarScopeParam}>
              <Save className="mr-2 h-4 w-4" />
              Aplicar alcance
            </Button>
          </div>
        </DialogContent>
      </Dialog>
  );
}
