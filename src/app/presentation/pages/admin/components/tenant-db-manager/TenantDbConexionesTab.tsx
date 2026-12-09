import { Database, Trash2, Radio, CheckCircle2, XCircle, Loader2, Pencil, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BTN_ROW_EDIT, BTN_ROW_PROBE, BTN_ROW_DELETE } from '@/app/utils/buttonStyles';
import { MigrationBadge } from './TenantDbPartes';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'abrirDlgNuevaConexion' | 'abrirDlgEditarConexion' | 'handleDesactivar' | 'handleCambiarEntorno' | 'handleProbarConectividad' | 'configs' | 'loading' | 'connectivityLoadingId' | 'esSuperAdmin' | 'resolverConfigId'>;

/** Sección de Conexiones de BD por Tenant (TenantDbConexionesTab); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbConexionesTab({ abrirDlgNuevaConexion, abrirDlgEditarConexion, handleDesactivar, handleCambiarEntorno, handleProbarConectividad, configs, loading, connectivityLoadingId, esSuperAdmin, resolverConfigId }: Props) {
  return (
      <TabsContent value="conexiones" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Configuraciones registradas</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : configs.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Database className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>No hay conexiones configuradas.</p>
                <Button variant="link" className="mt-1" onClick={abrirDlgNuevaConexion}>
                  Agregar la primera conexión
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pool</TableHead>
                    <TableHead>Jerarquía</TableHead>
                    <TableHead>Base de datos</TableHead>
                    <TableHead>Entorno</TableHead>
                    <TableHead>URL parametrizada</TableHead>
                    <TableHead>Migración</TableHead>
                    <TableHead>Colecciones sync</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {configs.map(cfg => {
                    const id = resolverConfigId(cfg);
                    const isCheckingConnectivity = connectivityLoadingId === id;
                    return (
                      <TableRow key={cfg.iud || cfg.dbName || resolverConfigId(cfg)}>
                        <TableCell className="font-medium text-sm max-w-[160px] truncate" title={cfg.poolName}>
                          {cfg.poolName || <span className="opacity-40 font-mono text-xs">{id.slice(0, 12)}…</span>}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="space-y-0.5">
                            <p className="font-medium">{cfg.secuenciaHijoLabel || '—'}</p>
                            <p className="text-muted-foreground">Nvl {cfg.nivelJerarquico ?? 1}</p>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          <div>{cfg.dbName}</div>
                          {cfg.backupReplicaDbName ? (
                            <p className="text-[11px] font-mono text-muted-foreground mt-0.5" title="Réplica en cluster padre">
                              backup: {cfg.backupReplicaDbName}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <Badge variant={cfg.productivo ? 'destructive' : 'outline'}>
                            {cfg.productivo ? 'PRODUCTIVA' : 'No productiva'}
                          </Badge>
                          {cfg.productivo && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">Solo lectura para sync</p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[160px] truncate" title={cfg.urlBase ?? '—'}>
                          {cfg.urlBase
                            ? <a href={cfg.urlBase} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">{cfg.urlBase}</a>
                            : <span className="opacity-40">—</span>
                          }
                        </TableCell>
                        <TableCell>
                          <MigrationBadge status={cfg.migrationStatus} />
                          {cfg.migrationError && (
                            <p className="text-xs text-destructive mt-1 max-w-[180px] truncate" title={cfg.migrationError}>
                              {cfg.migrationError}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {cfg.coleccionesSync?.filter(c => c.estado).length ?? 0} activas · {cfg.coleccionesSync?.filter(c => c.estado && c.autoSync).length ?? 0} auto
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {cfg.estado ? (
                            <span className="flex items-center gap-1 text-success text-sm">
                              <CheckCircle2 className="w-4 h-4" /> Activa
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-destructive text-sm">
                              <XCircle className="w-4 h-4" /> Inactiva
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            id={`tenant-db-editar-${id}`}
                            variant="outline"
                            size="icon"
                            className={BTN_ROW_EDIT}
                            title="Editar conexión"
                            onClick={() => void abrirDlgEditarConexion(cfg)}
                            disabled={!esSuperAdmin}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            id={`tenant-db-probar-${id}`}
                            variant="outline"
                            size="icon"
                            className={BTN_ROW_PROBE}
                            title="Probar conectividad de la BD"
                            onClick={() => void handleProbarConectividad(cfg)}
                            disabled={isCheckingConnectivity}
                          >
                            {isCheckingConnectivity
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : <Radio className="w-4 h-4" />
                            }
                          </Button>
                          <Button
                            id={`tenant-db-entorno-${id}`}
                            variant="outline"
                            size="icon"
                            className={BTN_ROW_EDIT}
                            title={cfg.productivo ? 'Quitar marca de productiva' : 'Marcar como productiva'}
                            onClick={() => void handleCambiarEntorno(cfg)}
                            disabled={!esSuperAdmin}
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </Button>
                          <Button
                            id={`tenant-db-eliminar-${id}`}
                            variant="outline"
                            size="icon"
                            className={BTN_ROW_DELETE}
                            title="Desactivar conexión"
                            onClick={() => handleDesactivar(id)}
                          >
                            <Trash2 className="w-4 h-4" />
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
      </TabsContent>
  );
}
