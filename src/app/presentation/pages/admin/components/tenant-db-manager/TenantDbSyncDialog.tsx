import Precarga from '@/app/presentation/components/common/Precarga';
import { RefreshCw, Radio, CheckCircle2, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { getConfigJerarquiaLabel } from '../../hooks/tenantDbManagerTipos';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'syncAutoSourceCandidates' | 'syncSourceCandidates' | 'coleccionesYaSincronizadas' | 'coleccionesNuevasDetectadas' | 'syncCollectionsFiltradas' | 'cargarColeccionesSync' | 'handleGuardarSyncConfig' | 'tenantSeleccionado' | 'dlgSync' | 'setDlgSync' | 'syncForm' | 'setSyncForm' | 'syncSaving' | 'syncCollections' | 'syncCollectionsLoading' | 'syncCollectionBusqueda' | 'setSyncCollectionBusqueda' | 'setSyncPreview' | 'resolverConfigId'>;

/** Sección de Conexiones de BD por Tenant (TenantDbSyncDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbSyncDialog({ syncAutoSourceCandidates, syncSourceCandidates, coleccionesYaSincronizadas, coleccionesNuevasDetectadas, syncCollectionsFiltradas, cargarColeccionesSync, handleGuardarSyncConfig, tenantSeleccionado, dlgSync, setDlgSync, syncForm, setSyncForm, syncSaving, syncCollections, syncCollectionsLoading, syncCollectionBusqueda, setSyncCollectionBusqueda, setSyncPreview, resolverConfigId }: Props) {
  return (
      <Dialog open={dlgSync} onOpenChange={setDlgSync}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Radio className="w-5 h-5" />
              Configurar sincronización
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-2 lg:grid-cols-2">
            <div className="rounded-md bg-muted px-3 py-2 text-xs lg:col-span-2">
              <p className="font-mono truncate">{tenantSeleccionado?.poolName || tenantSeleccionado?.dbName}</p>
              <p className="mt-1 text-muted-foreground">Destino cliente: {tenantSeleccionado?.dbName}</p>
            </div>

            <div className="space-y-1">
              <Label htmlFor="source-config">Conexión padre <span className="text-destructive">*</span></Label>
              {syncAutoSourceCandidates.length === 1 ? (
                <div className="rounded-md border bg-muted px-3 py-2 text-sm">
                  <p className="font-medium">
                    {syncAutoSourceCandidates[0].poolName || syncAutoSourceCandidates[0].dbName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Padre detectado automáticamente: {getConfigJerarquiaLabel(syncAutoSourceCandidates[0])}
                  </p>
                </div>
              ) : (
                <select
                  id="source-config"
                  className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 w-full"
                  value={syncForm.sourceConfigId}
                    onChange={e => {
                      const sourceConfigId = e.target.value;
                      setSyncForm(f => ({ ...f, sourceConfigId, coleccion: '', colecciones: [] }));
                      setSyncPreview(null);
                    }}
                >
                  <option value="">Selecciona la BD padre...</option>
                  {syncSourceCandidates.map((cfg, idx) => (
                    <option key={cfg.iud || cfg.dbName || `sync-src-${idx}`} value={cfg.iud}>
                      {cfg.poolName || cfg.dbName} | {getConfigJerarquiaLabel(cfg)} | {cfg.dbName}
                    </option>
                  ))}
                </select>
              )}
              <p className="text-xs text-muted-foreground">
                Esta conexión será el origen maestro desde donde se migran y sincronizan los datos.
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="coleccion-sync">Colecciones del padre <span className="text-destructive">*</span></Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!tenantSeleccionado || !syncForm.sourceConfigId || syncCollectionsLoading}
                  onClick={() => {
                    if (!tenantSeleccionado || !syncForm.sourceConfigId) return;
                    void cargarColeccionesSync(resolverConfigId(tenantSeleccionado), syncForm.sourceConfigId);
                  }}
                >
                  {syncCollectionsLoading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <RefreshCw className="w-3 h-3 mr-1" />}
                  Traer colecciones
                </Button>
              </div>
              {syncForm.modo === 'full' ? (
                <div className="rounded-md border bg-muted px-3 py-3 text-sm space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">Full valida lo existente contra el padre y solo agrega lo nuevo.</p>
                  </div>
                  {syncCollectionsLoading ? (
                    <p className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Consultando colecciones de la BD padre" /></p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{coleccionesYaSincronizadas.size} ya sincronizadas</Badge>
                      <Badge variant={coleccionesNuevasDetectadas.length > 0 ? 'default' : 'outline'}>
                        {coleccionesNuevasDetectadas.length} nuevas detectadas
                      </Badge>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {syncCollectionsLoading
                      ? <Precarga variante="linea" mensaje="Cargando colecciones del padre" />
                      : coleccionesNuevasDetectadas.length > 0
                        ? `Se agregarán ${coleccionesNuevasDetectadas.length} colecciones nuevas; las ${coleccionesYaSincronizadas.size} existentes no se tocan.`
                        : syncCollections.length > 0
                          ? 'No hay colecciones nuevas en el padre: ya tienes todas sincronizadas.'
                          : 'Aun no se ha detectado ninguna coleccion para sincronizar.'}
                  </p>
                </div>
              ) : (
                <div className="rounded-md border p-3 space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Selecciona una o varias colecciones especificas para esta sincronizacion.
                  </p>
                  {syncCollections.length > 0 && (
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={syncCollectionBusqueda}
                        onChange={(e) => setSyncCollectionBusqueda(e.target.value)}
                        placeholder="Buscar coleccion por nombre..."
                        className="h-8 pl-8 text-sm"
                      />
                    </div>
                  )}
                  <div className="max-h-48 overflow-auto">
                    {syncCollectionsFiltradas.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {syncCollectionsFiltradas.map((coleccion) => {
                          const checked = syncForm.colecciones.includes(coleccion);
                          return (
                            <label
                              key={coleccion}
                              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                                checked
                                  ? 'border-primary bg-primary/10 text-foreground'
                                  : 'border-border bg-background text-muted-foreground hover:border-primary/50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={checked}
                                onChange={(e) => {
                                  const marcado = e.target.checked;
                                  setSyncForm((prev) => ({
                                    ...prev,
                                    colecciones: marcado
                                      ? Array.from(new Set([...prev.colecciones, coleccion]))
                                      : prev.colecciones.filter((item) => item !== coleccion),
                                    coleccion: marcado ? coleccion : prev.coleccion === coleccion ? '' : prev.coleccion,
                                  }));
                                }}
                              />
                              <span>{coleccion}</span>
                              {coleccionesYaSincronizadas.has(coleccion) && (
                                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                  ya sincronizada
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {syncCollectionsLoading
                          ? <Precarga variante="linea" mensaje="Cargando colecciones del padre" />
                          : syncCollections.length > 0
                            ? 'Ninguna coleccion coincide con la busqueda.'
                            : 'No hay colecciones disponibles'}
                      </p>
                    )}
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Se listan directamente desde la BD padre para que puedas guardar una o varias y sincronizar sus datos despues.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Modo de sincronización</Label>
              <div className="flex gap-3">
                {(['full', 'incremental'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSyncForm(f => ({ ...f, modo: m }));
                      setSyncPreview(null);
                    }}
                    className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors
                      ${syncForm.modo === m
                        ? 'border-primary bg-primary/10 font-semibold'
                        : 'border-border bg-background text-muted-foreground hover:border-primary/50'}`}
                  >
                    {m === 'full' ? 'Full (todas las colecciones)' : 'Selectiva (una o varias)'}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Full guarda todas las colecciones detectadas del padre. Selectiva te deja elegir exactamente cuales quieres trabajar.
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm">Auto-Sync (Change Stream)</Label>
                <p className="text-xs text-muted-foreground">
                  Replica cambios del master en tiempo real
                </p>
              </div>
              <Switch
                checked={syncForm.autoSync}
                onCheckedChange={v => setSyncForm(f => ({ ...f, autoSync: v }))}
              />
            </div>
            <div className="rounded-md border p-3 text-xs text-muted-foreground lg:col-span-2">
              El filtro, el preview y la ejecucion manual de datos se manejan en el modal "Sincronizar datos" de cada coleccion guardada.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDlgSync(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGuardarSyncConfig} disabled={syncSaving}>
              {syncSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Guardar sync
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
