import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Vista de respuesta «tabla-nvl-global»: niveles globales con sus acciones. */
export function TablaNvlGlobal({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const {
    nvlGlobalListData, nvlGlobalListLoading, nvlGlobalActionId, canManageGlobalNvlState, fetchNvlGlobalList,
    openNvlListEditModal, handleDeactivateNvlGlobal, handleDeleteNvlGlobal,
  } = ctx;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Tabla de niveles globales</p>
          <p className="text-xs text-muted-foreground">Vista estetica del catalogo base y su relacion con la parametrizacion hija.</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-card">
            {nvlGlobalListData.length} registros
          </Badge>
          <Button type="button" variant="outline" size="sm" onClick={() => void fetchNvlGlobalList()} disabled={nvlGlobalListLoading}>
            {nvlGlobalListLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-2 gap-0 bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <div className="px-4 py-3">Resumen del nivel</div>
          <div className="px-4 py-3 text-left lg:text-right">Estado y acciones</div>
        </div>
        <div className="divide-y divide-border bg-card">
          {nvlGlobalListData.map((item) => {
            const itemId = String(item?.iud || item?._id || '');
            const busy = nvlGlobalActionId === itemId;
            return (
              <div
                key={itemId || `${item?.nvl}-${item?.generation_tenant}`}
                className="grid gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.95fr)]"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="bg-card">NVL {String(item?.nvl ?? '-')}</Badge>
                    <Badge variant="secondary">Secuencia #{Number(item?.secuencia ?? item?.orden ?? 0)}</Badge>
                    <Badge variant={item?.estado === false ? 'secondary' : 'default'}>
                      {item?.estado === false ? 'Inactivo' : 'Activo'}
                    </Badge>
                  </div>
                  <div className="rounded-xl border border-border bg-background px-4 py-3">
                    <div className="flex flex-col gap-1 text-foreground">
                      <p className="text-base font-semibold">{String(item?.nombre ?? 'Sin nombre')}</p>
                      <p className="font-mono text-xs">{String(item?.generation_tenant ?? 'SIN-CLAVE')}</p>
                      <p className="text-sm">{String(item?.descripcion ?? 'Sin descripcion')}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-card px-3 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide">Acceso libre</p>
                      <p className={`mt-2 inline-block rounded px-2 text-sm font-semibold ${item?.securityPlatform ? 'bg-success text-success-foreground' : 'bg-warning text-warning-foreground'}`}>
                        {item?.securityPlatform ? 'true' : 'false'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-card px-3 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide">Registro</p>
                      <p className="mt-2 break-all text-xs">{itemId || 'Sin id'}</p>
                    </div>
                  </div>
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide">Acciones disponibles</p>
                    {canManageGlobalNvlState ? (
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => openNvlListEditModal(item)} disabled={busy}>
                          <Pencil className="h-3.5 w-3.5" />
                          Update
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => void handleDeactivateNvlGlobal(item)} disabled={busy || item?.estado === false}>
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Desactivar'}
                        </Button>
                        <Button type="button" variant="destructive" size="sm" className="gap-1" onClick={() => void handleDeleteNvlGlobal(item)} disabled={busy}>
                          <Trash2 className="h-3.5 w-3.5" />
                          Eliminar
                        </Button>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs">
                        Sin acciones para este scope
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {!nvlGlobalListData.length ? (
            <div className="px-4 py-6 text-sm">No hay niveles globales para mostrar.</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
