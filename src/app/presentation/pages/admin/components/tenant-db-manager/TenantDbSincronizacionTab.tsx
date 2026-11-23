import { Database, Plus, Trash2, Play, Radio, CircleDot, Clock, Loader2, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'abrirDlgSync' | 'abrirDlgSyncMasivo' | 'handleRemoverSync' | 'handleRevisarNovedades' | 'handleAbrirSyncDatos' | 'toggleExpand' | 'configs' | 'connectivityLoadingId' | 'expandedRows' | 'syncFiltroPorConfig' | 'setSyncFiltroPorConfig' | 'novedadesPorConfig' | 'novedadesLoadingId' | 'syncManualLoading' | 'resolverConfigId'>;

/** Sección de Conexiones de BD por Tenant (TenantDbSincronizacionTab); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbSincronizacionTab({ abrirDlgSync, abrirDlgSyncMasivo, handleRemoverSync, handleRevisarNovedades, handleAbrirSyncDatos, toggleExpand, configs, connectivityLoadingId, expandedRows, syncFiltroPorConfig, setSyncFiltroPorConfig, novedadesPorConfig, novedadesLoadingId, syncManualLoading, resolverConfigId }: Props) {
  return (
      <TabsContent value="sync" className="mt-4 space-y-4">
        {configs.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              <Radio className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Primero registra al menos una conexión de BD.</p>
            </CardContent>
          </Card>
        ) : (
          configs.map((cfg, cfgIdx) => {
            const id = resolverConfigId(cfg);
            const expanded = expandedRows.has(cfg.iud);
            const colsActivas = cfg.coleccionesSync?.filter(c => c.estado) ?? [];
            const isCheckingConnectivity = connectivityLoadingId === id;
            const novedades = novedadesPorConfig[id];
            const revisandoNovedades = novedadesLoadingId === id;
            const syncFiltroTexto = syncFiltroPorConfig[cfg.iud] ?? '';
            const colsFiltradas = syncFiltroTexto.trim()
              ? colsActivas.filter(c => c.coleccion.toLowerCase().includes(syncFiltroTexto.trim().toLowerCase()))
              : colsActivas;

            return (
              <Card key={cfg.iud || cfg.dbName || `cfg-${cfgIdx}`}>
                <CardHeader
                  className="cursor-pointer select-none"
                  onClick={() => toggleExpand(cfg.iud)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Database className="w-5 h-5 text-primary" />
                      <div>
                        <p className="font-semibold text-sm">{cfg.poolName || cfg.dbName}</p>
                        <p className="text-xs text-muted-foreground">{cfg.dbName}</p>
                      </div>
                      <Badge variant="outline">{colsActivas.length} sync guardadas</Badge>
                    </div>
                    <div className="hidden flex-1 px-4 lg:block">
                      {colsActivas.length > 0 ? (
                        <div className="space-y-1" onClick={e => e.stopPropagation()}>
                          <p className="text-xs font-medium text-muted-foreground">Filtrar por nombre de colección</p>
                          <Input
                            value={syncFiltroTexto}
                            onChange={e => setSyncFiltroPorConfig(prev => ({ ...prev, [cfg.iud]: e.target.value }))}
                            placeholder="Ej: acciones, inventario..."
                            className="h-8 text-xs max-w-xs"
                          />
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">Sin sincronizaciones de datos guardadas.</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={colsActivas.length === 0 || revisandoNovedades}
                        onClick={e => {
                          e.stopPropagation();
                          void handleRevisarNovedades(cfg);
                        }}
                        title="Consulta de solo lectura: no sincroniza ni guarda datos"
                      >
                        {revisandoNovedades
                          ? <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          : <Bell className="w-3 h-3 mr-1" />}
                        Buscar novedades
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={e => { e.stopPropagation(); abrirDlgSync(cfg); }}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Explorar padre / agregar sync
                      </Button>
                      {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </CardHeader>

                {expanded && (
                  <CardContent className="pt-0">
                    <Separator className="mb-4" />
                    {novedades && (
                      <div className="mb-4 space-y-3 rounded-md border bg-muted/40 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">Resultado de la consulta de novedades</p>
                            <p className="text-xs text-muted-foreground">
                              Solo lectura · {novedades.totalColecciones} colecciones revisadas · {(novedades.duracionMs / 1000).toFixed(1)} s
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant={novedades.coleccionesConNovedades > 0 ? 'default' : 'outline'}>
                              {novedades.coleccionesConNovedades} con novedades
                            </Badge>
                            <Badge variant="outline">{novedades.totalNuevos} nuevos</Badge>
                            <Badge variant="outline">{novedades.totalActualizados} actualizados</Badge>
                          </div>
                        </div>

                        {novedades.resultados.filter(item => item.totalPendientes > 0 || item.error).length === 0 ? (
                          <p className="rounded-md bg-background p-3 text-sm text-muted-foreground">
                            No se encontraron documentos nuevos ni actualizados.
                          </p>
                        ) : (
                          <div className="max-h-64 overflow-auto rounded-md border bg-background">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Colección</TableHead>
                                  <TableHead>Nuevos</TableHead>
                                  <TableHead>Actualizados</TableHead>
                                  <TableHead>Pendientes</TableHead>
                                  <TableHead>Estado</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {novedades.resultados
                                  .filter(item => item.totalPendientes > 0 || item.error)
                                  .map(item => (
                                    <TableRow key={`novedad-${item.coleccion}`}>
                                      <TableCell className="font-mono text-xs">{item.coleccion}</TableCell>
                                      <TableCell>{item.nuevos}</TableCell>
                                      <TableCell>{item.actualizados}</TableCell>
                                      <TableCell className="font-semibold">{item.totalPendientes}</TableCell>
                                      <TableCell>
                                        {item.error
                                          ? <span className="text-xs text-destructive">{item.error}</span>
                                          : <Badge variant="secondary">Novedades</Badge>}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </div>
                    )}
                    {colsActivas.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">
                          No hay sincronizaciones guardadas para esta conexión. Usa el botón de arriba para traer las colecciones reales del padre.
                        </p>
                    ) : colsFiltradas.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">
                          Ninguna colección coincide con &quot;{syncFiltroTexto}&quot;.
                        </p>
                    ) : (
                      <div className="space-y-3">
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          onClick={() => abrirDlgSyncMasivo(cfg)}
                          title="Abrir sincronización masiva de todas las colecciones guardadas"
                        >
                          <Play className="w-3 h-3 mr-1" />
                          Sincronizar todo ({colsActivas.length})
                        </Button>
                      </div>
                      <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Colección</TableHead>
                            <TableHead>Auto-Sync</TableHead>
                            <TableHead>Modo</TableHead>
                            <TableHead>Último sync</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {colsFiltradas.map(col => {
                            const syncKey = `${id}:${col.coleccion}`;
                            const isSyncing = syncManualLoading === syncKey;
                            return (
                              <TableRow key={col.coleccion}>
                                <TableCell className="font-mono text-sm">{col.coleccion}</TableCell>
                                <TableCell>
                                  {col.autoSync ? (
                                    <span className="flex items-center gap-1 text-success text-xs">
                                      <CircleDot className="w-3 h-3" /> En vivo
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1 text-muted-foreground text-xs">
                                      <Clock className="w-3 h-3" /> Manual
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary" className="text-xs">{col.modo}</Badge>
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {col.ultimoSyncAt
                                    ? new Date(col.ultimoSyncAt).toLocaleString('es-CO')
                                    : '—'
                                  }
                                </TableCell>
                                <TableCell className="text-right space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isSyncing}
                                    onClick={() => handleAbrirSyncDatos(cfg, col)}
                                    title="Abrir sincronizacion de datos"
                                  >
                                    {isSyncing
                                      ? <Loader2 className="w-3 h-3 animate-spin" />
                                      : <Play className="w-3 h-3" />
                                    }
                                    <span className="ml-1">Sincronizar datos</span>
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleRemoverSync(cfg, col.coleccion)}
                                    title="Remover del sync"
                                  >
                                    <Trash2 className="w-3 h-3 text-destructive" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                      </div>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })
        )}
      </TabsContent>
  );
}
