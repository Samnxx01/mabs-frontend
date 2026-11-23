import { Database, RefreshCw, Radio, CircleDot, CheckCircle2, XCircle, Clock, Loader2, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TabsContent } from '@/components/ui/tabs';
import { READY_STATE_LABEL, READY_STATE_COLOR } from '../../hooks/tenantDbManagerTipos';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'metricasMigracion' | 'cargarPool' | 'abrirDlgSync' | 'configs' | 'pool' | 'poolLoading' | 'resolverConfigId'>;

/** Sección de Conexiones de BD por Tenant (TenantDbPoolTab); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbPoolTab({ metricasMigracion, cargarPool, abrirDlgSync, configs, pool, poolLoading, resolverConfigId }: Props) {
  return (
      <TabsContent value="pool" className="mt-4 space-y-4">
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={cargarPool} disabled={poolLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${poolLoading ? 'animate-spin' : ''}`} />
            Refrescar
          </Button>
        </div>

        {/* KPIs de la migración */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Conexiones activas</p>
              <p className="text-xl font-semibold">{metricasMigracion.conexionesActivas}<span className="text-sm text-muted-foreground">/{metricasMigracion.totalConexiones}</span></p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Colecciones sincronizadas</p>
              <p className="text-xl font-semibold">{metricasMigracion.coleccionesSincronizadas}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><CircleDot className="w-3 h-3 text-success" /> En vivo</p>
              <p className="text-xl font-semibold">{metricasMigracion.enVivo}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> Manual</p>
              <p className="text-xl font-semibold">{metricasMigracion.manual}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><Radio className="w-3 h-3" /> Watchers activos</p>
              <p className="text-xl font-semibold">{metricasMigracion.watchersActivos}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                {metricasMigracion.migracionesFallidas > 0
                  ? <XCircle className="w-3 h-3 text-destructive" />
                  : <CheckCircle2 className="w-3 h-3 text-success" />}
                Migraciones fallidas
              </p>
              <p className={`text-xl font-semibold ${metricasMigracion.migracionesFallidas > 0 ? 'text-destructive' : ''}`}>
                {metricasMigracion.migracionesFallidas}
              </p>
            </CardContent>
          </Card>
        </div>
        {metricasMigracion.ultimoSyncAt && (
          <p className="text-xs text-muted-foreground">
            Última sincronización registrada: {metricasMigracion.ultimoSyncAt.toLocaleString('es-CO')}
          </p>
        )}

        {poolLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : !pool ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              <Activity className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Haz clic en la pestaña para cargar el estado del pool.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pool de conexiones */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Conexiones activas en pool
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(pool.pool).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin conexiones en pool.</p>
                ) : (
                  <ul className="space-y-3">
                    {Object.entries(pool.pool).map(([tenantId, conn]) => {
                      const cfgDeEstaConexion = configs.find(c => resolverConfigId(c) === tenantId);
                      return (
                        <li key={tenantId} className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-mono text-xs">{tenantId.slice(0, 20)}…</p>
                            <p className="text-xs text-muted-foreground">{conn.nombre}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`text-xs font-medium ${READY_STATE_COLOR[conn.readyState] ?? 'text-muted-foreground'}`}>
                              {READY_STATE_LABEL[conn.readyState] ?? 'Desconocido'}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={!cfgDeEstaConexion}
                              title={cfgDeEstaConexion ? 'Abrir modal de sincronización' : 'No se encontró la conexión asociada'}
                              onClick={() => cfgDeEstaConexion && abrirDlgSync(cfgDeEstaConexion)}
                            >
                              <Radio className="w-3 h-3 mr-1" />
                              Sincronizar
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Watchers activos */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Radio className="w-4 h-4" />
                  Change Streams activos
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pool.watchersActivos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sin watchers activos.</p>
                ) : (
                  <ul className="space-y-2">
                    {/* Clave real del backend: `${configId}:${sourceId}:${coleccion}` (3 partes) */}
                    {pool.watchersActivos.map(w => {
                      const [tid, , ...colParts] = w.split(':');
                      const col = colParts.join(':');
                      return (
                        <li key={w} className="flex items-center gap-2 text-sm">
                          <CircleDot className="w-3 h-3 text-success shrink-0" />
                          <span className="font-mono text-xs">{tid?.slice(0, 10)}…</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="font-medium">{col}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </TabsContent>
  );
}
