import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Sección de catálogo base del tenant (CatalogoNvlDialog); solo pinta con el ctx que le entrega `useParametrizacionCatologTenant`. */
export function CatalogoNvlDialog({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const { canManageGlobalNvlState, formatKeyFromText, applyNvlModalToParent, handleSaveNvlModal, nvlCatalogoGuardado, nvlModalOpen, setNvlModalOpen, nvlModalSaving, nvlModalState, setNvlModalState } = ctx;
  return (
      <Dialog open={nvlModalOpen} onOpenChange={setNvlModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Parametrizar NVL global</DialogTitle>
            <DialogDescription>
              Configura el nivel y aplica sus valores al formulario padre antes de ejecutar el endpoint.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5">
            <div className="rounded-lg border border-border bg-muted p-4">
              <p className="text-sm font-medium text-foreground">Catalogo NVL guardado</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Aqui ves la informacion existente en `generacionGlobalNvlRoles` para reutilizar el catalogo padre y evitar duplicados.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {nvlCatalogoGuardado.length > 0 ? (
                  nvlCatalogoGuardado.map((item) => (
                    <button
                      key={`nvl-catalog-${item?.iud || item?._id || item?.nvl}`}
                      type="button"
                      className="rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-destructive/30 hover:bg-destructive/10"
                      onClick={() =>
                        setNvlModalState({
                          nvl: String(item?.nvl ?? ''),
                          generation_tenant: String(item?.generation_tenant ?? ''),
                          nombre: String(item?.nombre ?? ''),
                          descripcion: String(item?.descripcion ?? ''),
                        })
                      }
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-card">
                          NVL {String(item?.nvl ?? '')}
                        </Badge>
                        <span className="text-xs font-mono text-muted-foreground">
                          {String(item?.generation_tenant ?? '') || 'SIN-CLAVE'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-medium text-foreground">
                        {String(item?.nombre ?? '') || 'Sin nombre visible'}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {String(item?.descripcion ?? '') || 'Sin descripcion parametrizada'}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Secuencia relacionada: {Number(item?.orden ?? 0)}
                      </p>
                    </button>
                  ))
                ) : (
                  <Badge variant="outline" className="bg-card">Sin registros en generacionGlobalNvlRoles</Badge>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Numero de nivel</Label>
                <Input
                  value={nvlModalState.nvl}
                  type="number"
                  placeholder="Ej: 3"
                  onChange={(e) =>
                    setNvlModalState((prev) => {
                      const nextNvl = e.target.value;
                      const nextNombre = prev.nombre && !/^NVL\s+\d+$/i.test(prev.nombre) ? prev.nombre : (nextNvl ? `NVL ${nextNvl}` : '');
                      const nextKey = prev.generation_tenant && !/^TENANT-NVL-\d+$/i.test(prev.generation_tenant)
                        ? prev.generation_tenant
                        : formatKeyFromText(nextNombre || `TENANT-NVL-${nextNvl}`);
                      return {
                        ...prev,
                        nvl: nextNvl,
                        nombre: nextNombre,
                        generation_tenant: nextKey,
                        descripcion: prev.descripcion && !/^Nivel global \d+$/i.test(prev.descripcion)
                          ? prev.descripcion
                          : (nextNvl ? `Nivel global ${nextNvl}` : ''),
                      };
                    })
                  }
                />
              </div>

              <div className="grid gap-1.5">
                <Label>Clave interna</Label>
                <Input
                  value={nvlModalState.generation_tenant}
                  placeholder="Ej: TENANT-REGIONAL"
                  onChange={(e) =>
                    setNvlModalState((prev) => ({
                      ...prev,
                      generation_tenant: formatKeyFromText(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="grid gap-1.5">
                <Label>Nombre visible</Label>
                <Input
                  value={nvlModalState.nombre}
                  placeholder="Ej: REGIONAL"
                  onChange={(e) =>
                    setNvlModalState((prev) => ({
                      ...prev,
                      nombre: e.target.value.toUpperCase(),
                    }))
                  }
                />
              </div>

              <div className="grid gap-1.5">
                <Label>Descripcion</Label>
                <Input
                  value={nvlModalState.descripcion}
                  placeholder="Ej: Administrador regional"
                  onChange={(e) =>
                    setNvlModalState((prev) => ({
                      ...prev,
                      descripcion: e.target.value,
                    }))
                  }
                />
              </div>

            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setNvlModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleSaveNvlModal()}
              disabled={!nvlModalState.nvl.trim() || nvlModalSaving || !canManageGlobalNvlState}
            >
              {nvlModalSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {nvlModalSaving ? 'Guardando...' : 'Guardar parametrizacion'}
            </Button>
            <Button
              type="button"
              onClick={() => applyNvlModalToParent(ctx.selectedEndpoint.id)}
              disabled={!nvlModalState.nvl.trim()}
            >
              Aplicar al formulario
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
