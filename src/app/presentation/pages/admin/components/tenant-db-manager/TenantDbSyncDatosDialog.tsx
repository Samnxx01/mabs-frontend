import { Play, Loader2, Eye, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { getPreviewEntries } from '../../hooks/tenantDbManagerTipos';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'resolveSourceConfigIdFromCol' | 'handlePreviewSyncDatos' | 'handleEjecutarSyncDatos' | 'configs' | 'syncManualLoading' | 'dlgSyncDatos' | 'setDlgSyncDatos' | 'syncDataTarget' | 'syncDataForm' | 'setSyncDataForm' | 'syncPreview' | 'syncPreviewLoading' | 'setDlgSyncManual' | 'resolverConfigId'>;

/** Sección de Conexiones de BD por Tenant (TenantDbSyncDatosDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbSyncDatosDialog({ resolveSourceConfigIdFromCol, handlePreviewSyncDatos, handleEjecutarSyncDatos, configs, syncManualLoading, dlgSyncDatos, setDlgSyncDatos, syncDataTarget, syncDataForm, setSyncDataForm, syncPreview, syncPreviewLoading, setDlgSyncManual, resolverConfigId }: Props) {
  return (
      <Dialog open={dlgSyncDatos} onOpenChange={setDlgSyncDatos}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden p-0 sm:p-0">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 px-6 pt-6">
              <Play className="w-5 h-5" />
              Sincronizacion de datos
            </DialogTitle>
          </DialogHeader>

          {syncDataTarget && (
            <div className="flex min-h-0 max-h-[calc(90vh-80px)] flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-2">
            <div className="grid gap-4 lg:grid-cols-2 pb-4">
              <div className="rounded-md bg-muted px-3 py-2 text-sm space-y-1 lg:col-span-2">
                <p className="font-medium">
                  {syncDataTarget.col.coleccion}
                </p>
                <p className="text-xs text-muted-foreground">
                  Origen: {configs.find((cfg) => resolverConfigId(cfg) === resolveSourceConfigIdFromCol(syncDataTarget.col))?.poolName || 'BD padre'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Destino: {syncDataTarget.config.poolName || syncDataTarget.config.dbName}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Modo de sincronizacion de datos</Label>
                <div className="flex gap-3">
                  {(['full', 'incremental'] as const).map((modo) => (
                    <button
                      key={modo}
                      type="button"
                      onClick={() => {
                        setSyncDataForm((prev) => ({ ...prev, modo, selectedIds: modo === 'full' ? [] : prev.selectedIds }));
                        if (modo === 'incremental') void handlePreviewSyncDatos('incremental');
                      }}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors
                        ${syncDataForm.modo === modo
                          ? 'border-primary bg-primary/10 font-semibold'
                          : 'border-border bg-background text-muted-foreground hover:border-primary/50'}`}
                    >
                      {modo === 'full' ? 'Full (todos los registros del padre)' : 'Incremental (seleccionar registros)'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {syncDataForm.modo === 'full'
                    ? 'Full sincroniza todos los registros existentes del padre para esta coleccion.'
                    : 'Incremental te permite revisar los registros del padre y escoger exactamente cuales quieres sincronizar.'}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Filtro manual</Label>
                <div className="rounded-md border p-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                      El JSON solo aparece si lo solicitas manualmente.
                    </p>
                    <Button type="button" variant="outline" size="sm" onClick={() => setDlgSyncManual(true)}>
                      <Pencil className="w-3 h-3 mr-1" />
                      Configurar JSON manual
                    </Button>
                  </div>
                  {syncDataForm.filtroTexto.trim() ? (
                    <pre className="max-h-24 overflow-auto rounded-md bg-muted p-2 text-[11px] leading-relaxed">
                      {syncDataForm.filtroTexto}
                    </pre>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Sin filtro manual. Se usaran todos los registros del padre segun el modo seleccionado.
                    </p>
                  )}
                </div>
              </div>

                <div className="rounded-md border p-3 space-y-3 lg:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">Preview de datos</p>
                      <p className="text-xs text-muted-foreground">
                        Consulta cuantos registros existen en el padre, en el cliente y cuantos quedan pendientes.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handlePreviewSyncDatos()}
                    disabled={syncPreviewLoading}
                  >
                    {syncPreviewLoading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Eye className="w-4 h-4 mr-1" />}
                    Ver datos
                  </Button>
                </div>

                {syncPreview && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">Origen: {syncPreview.totalOrigen}</Badge>
                      <Badge variant="outline">Destino: {syncPreview.totalDestino}</Badge>
                      <Badge variant="secondary">Pendientes: {syncPreview.pendientes}</Badge>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">Registros en padre</p>
                        <p className="mt-1 text-2xl font-semibold">{syncPreview.totalOrigen}</p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">Registros en destino</p>
                        <p className="mt-1 text-2xl font-semibold">{syncPreview.totalDestino}</p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">Pendientes</p>
                        <p className="mt-1 text-2xl font-semibold">{syncPreview.pendientes}</p>
                      </div>
                    </div>

                    <div className={`grid gap-3 ${syncDataForm.modo === 'full' ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
                      <div className="space-y-2">
                        <p className="text-xs font-medium">
                          {syncDataForm.modo === 'full' ? 'Muestra origen' : 'Registros del padre disponibles'}
                        </p>
                        <div className="grid gap-2">
                          {syncPreview.muestraOrigen.slice(0, syncDataForm.modo === 'full' ? 6 : 8).map((doc, index) => {
                            const rawId = String(doc?._id || doc?.iud || '');
                            const checked = syncDataForm.selectedIds.includes(rawId);
                            const interactive = syncDataForm.modo === 'incremental';
                            const Tag = interactive ? 'button' : 'div';
                            return (
                              <Tag
                                key={rawId || `origen-${index}`}
                                type={interactive ? 'button' : undefined}
                                onClick={interactive ? () => {
                                  if (!rawId) return;
                                  setSyncDataForm((prev) => ({
                                    ...prev,
                                    selectedIds: checked
                                      ? prev.selectedIds.filter((id) => id !== rawId)
                                      : Array.from(new Set([...prev.selectedIds, rawId])),
                                  }));
                                } : undefined}
                                className={`rounded-md border p-3 text-left text-xs ${interactive ? 'transition-colors' : ''} ${
                                  interactive && checked
                                    ? 'border-primary bg-primary/10'
                                    : 'bg-muted/40 hover:border-primary/50'
                                }`}
                              >
                                <div className="mb-2 flex items-center justify-between gap-2">
                                  <p className="break-all font-mono text-[11px] text-muted-foreground">
                                    {rawId || `registro-${index + 1}`}
                                  </p>
                                  {interactive ? (
                                    <Badge variant={checked ? 'default' : 'outline'}>
                                      {checked ? 'Seleccionado' : 'Disponible'}
                                    </Badge>
                                  ) : null}
                                </div>
                                <div className="space-y-1">
                                  {getPreviewEntries(doc as Record<string, unknown>).map(([key, value]) => (
                                    <div key={key} className="flex items-start justify-between gap-3">
                                      <span className="font-medium">{key}</span>
                                      <span className="break-all text-right text-muted-foreground">
                                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </Tag>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-medium">Registros actuales en destino</p>
                        <div className="grid gap-2">
                          {syncPreview.muestraDestino.slice(0, syncDataForm.modo === 'full' ? 6 : 8).map((doc, index) => (
                            <div key={`${String(doc?._id || index)}:destino`} className="rounded-md border bg-muted/40 p-3 text-xs">
                              <p className="mb-2 break-all font-mono text-[11px] text-muted-foreground">
                                {String((doc as Record<string, unknown>)?._id || `destino-${index + 1}`)}
                              </p>
                              <div className="space-y-1">
                                {getPreviewEntries(doc as Record<string, unknown>).map(([key, value]) => (
                                  <div key={key} className="flex items-start justify-between gap-3">
                                    <span className="font-medium">{key}</span>
                                    <span className="break-all text-right text-muted-foreground">
                                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {syncDataForm.modo === 'full' ? (
                        <div className="space-y-2">
                          <p className="text-xs font-medium">Pendientes de sincronizar</p>
                          <div className="grid gap-2">
                            {syncPreview.muestraPendientes.slice(0, 6).map((doc, index) => (
                              <div key={`${String((doc as Record<string, unknown>)?._id || index)}:pendiente`} className="rounded-md border bg-warning/10 p-3 text-xs">
                                <p className="mb-2 break-all font-mono text-[11px] text-muted-foreground">
                                  {String((doc as Record<string, unknown>)?._id || `pendiente-${index + 1}`)}
                                </p>
                                <div className="space-y-1">
                                  {getPreviewEntries(doc as Record<string, unknown>).map(([key, value]) => (
                                    <div key={key} className="flex items-start justify-between gap-3">
                                      <span className="font-medium">{key}</span>
                                      <span className="break-all text-right text-muted-foreground">
                                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    {syncDataForm.modo === 'incremental' && syncPreview.muestraOrigen.length > 0 ? (
                      <div className="rounded-md border p-3 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium">Seleccion de registros del padre</p>
                            <p className="text-xs text-muted-foreground">
                              En incremental puedes escoger registros especificos del padre para sincronizar.
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSyncDataForm((prev) => ({
                                ...prev,
                                selectedIds: syncPreview.muestraOrigen
                                  .map((doc) => String(doc?._id || doc?.iud || '').trim())
                                  .filter(Boolean),
                              }))}
                            >
                              Seleccionar todos
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSyncDataForm((prev) => ({ ...prev, selectedIds: [] }))}
                            >
                              Limpiar
                            </Button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline">Registros listados: {syncPreview.muestraOrigen.length}</Badge>
                          <Badge variant="secondary">Seleccionados: {syncDataForm.selectedIds.length}</Badge>
                        </div>
                        <div className="max-h-56 overflow-auto rounded-md border bg-muted/20 p-3">
                          <div className="flex flex-wrap gap-2">
                            {syncPreview.muestraOrigen.map((doc, docIdx) => {
                              const rawId = String(doc?._id || doc?.iud || '');
                              const checked = syncDataForm.selectedIds.includes(rawId);
                              const codigo = String((doc as Record<string, unknown>)?.codigo || '');
                              const secuencia = (doc as Record<string, unknown>)?.secuencia;
                              const secuenciaLabel = secuencia !== undefined && secuencia !== null && secuencia !== ''
                                ? `Seq: ${String(secuencia)}`
                                : rawId.slice(-12);
                              return (
                                <button
                                  key={rawId || `orig-${docIdx}`}
                                  type="button"
                                  onClick={() => {
                                    if (!rawId) return;
                                    setSyncDataForm((prev) => ({
                                      ...prev,
                                      selectedIds: checked
                                        ? prev.selectedIds.filter((id) => id !== rawId)
                                        : Array.from(new Set([...prev.selectedIds, rawId])),
                                    }));
                                  }}
                                  className={`inline-flex cursor-pointer flex-col items-start rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                                    checked
                                      ? 'border-primary bg-primary/10 text-foreground'
                                      : 'border-border bg-background text-muted-foreground hover:border-primary/50'
                                  }`}
                                >
                                  {codigo && <span className="max-w-[160px] truncate font-medium text-foreground/80">{codigo}</span>}
                                  <span className="font-mono text-[10px] opacity-70">{secuenciaLabel}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Si no marcas ninguno, incremental tomara todos los pendientes del padre segun el filtro.
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
              </div>
              </div>
              <DialogFooter className="shrink-0 border-t bg-background px-6 py-4">
                <Button variant="outline" onClick={() => setDlgSyncDatos(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleEjecutarSyncDatos} disabled={syncPreviewLoading || !syncDataTarget}>
                  {syncManualLoading && syncDataTarget ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
                  Sincronizar ahora
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
  );
}
