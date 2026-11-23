import { Database, Play, Radio, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { READY_STATE_LABEL, READY_STATE_COLOR, getConfigJerarquiaLabel } from '../../hooks/tenantDbManagerTipos';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'resolveSourceConfigIdFromCol' | 'handleAbrirSyncDatos' | 'configs' | 'dlgEstadoSync' | 'setDlgEstadoSync' | 'estadoSyncConfig' | 'pool' | 'resolverConfigId'>;

/** Sección de Conexiones de BD por Tenant (TenantDbEstadoSyncDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbEstadoSyncDialog({ resolveSourceConfigIdFromCol, handleAbrirSyncDatos, configs, dlgEstadoSync, setDlgEstadoSync, estadoSyncConfig, pool, resolverConfigId }: Props) {
  return (
      <Dialog open={dlgEstadoSync} onOpenChange={setDlgEstadoSync}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Radio className="w-5 h-5" />
              Estado de sincronizacion
            </DialogTitle>
          </DialogHeader>

          {estadoSyncConfig && (
            <div className="grid gap-4 py-2 lg:grid-cols-2">
              <div className="rounded-md bg-muted px-3 py-3 text-sm space-y-1 lg:col-span-2">
                <p className="font-medium">{estadoSyncConfig.poolName || estadoSyncConfig.dbName}</p>
                <p className="text-xs text-muted-foreground">Base de datos: {estadoSyncConfig.dbName}</p>
                <p className="text-xs text-muted-foreground">
                  Jerarquia: {getConfigJerarquiaLabel(estadoSyncConfig)} | Nivel {estadoSyncConfig.nivelJerarquico || 1}
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Database className="w-4 h-4" />
                    Conexion actual
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {(() => {
                    const configId = resolverConfigId(estadoSyncConfig);
                    const poolActual = pool?.pool?.[configId];
                    const watchersDetectados = (pool?.watchersActivos ?? []).filter((watcher) =>
                      String(watcher).startsWith(`${configId}:`)
                    );
                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Estado pool</span>
                          <span className={`text-xs font-medium ${READY_STATE_COLOR[poolActual?.readyState ?? 0] ?? 'text-muted-foreground'}`}>
                            {READY_STATE_LABEL[poolActual?.readyState ?? 0]}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Nombre conexion</span>
                          <span className="font-mono text-xs">{poolActual?.nombre || 'Sin abrir en pool'}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Watchers activos</span>
                          <Badge variant="outline">{watchersDetectados.length}</Badge>
                        </div>
                      </>
                    );
                  })()}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Resumen de sincronizacion
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Sync activas</span>
                    <Badge variant="secondary">
                      {estadoSyncConfig.coleccionesSync?.filter((item) => item.estado).length ?? 0}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Auto-sync activas</span>
                    <Badge variant="outline">
                      {estadoSyncConfig.coleccionesSync?.filter((item) => item.estado && item.autoSync).length ?? 0}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Colecciones sincronizadas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(estadoSyncConfig.coleccionesSync?.filter((item) => item.estado).length ?? 0) === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">
                        Esta conexion aun no tiene colecciones sincronizadas.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Coleccion</TableHead>
                            <TableHead>Origen</TableHead>
                            <TableHead>Modo</TableHead>
                            <TableHead>Ultimo preview</TableHead>
                            <TableHead>Ultimo sync</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(estadoSyncConfig.coleccionesSync || []).filter((item) => item.estado).map((col) => {
                            const sourceId = resolveSourceConfigIdFromCol(col);
                            const origen = configs.find((cfg) => resolverConfigId(cfg) === sourceId);
                            return (
                              <TableRow key={`${estadoSyncConfig.iud}:${col.coleccion}`}>
                                <TableCell className="font-mono text-sm">{col.coleccion}</TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {origen?.poolName || origen?.dbName || 'BD padre'}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="text-xs">{col.modo}</Badge>
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  <div>Origen: {col.previewTotalOrigen ?? 0}</div>
                                  <div>Destino: {col.previewTotalDestino ?? 0}</div>
                                  <div>Pendientes: {col.previewPendientes ?? 0}</div>
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {col.ultimoSyncAt ? new Date(col.ultimoSyncAt).toLocaleString('es-CO') : '—'}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      handleAbrirSyncDatos(estadoSyncConfig, col);
                                      setDlgEstadoSync(false);
                                    }}
                                  >
                                    <Play className="w-3 h-3 mr-1" />
                                    Sincronizar datos
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDlgEstadoSync(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
