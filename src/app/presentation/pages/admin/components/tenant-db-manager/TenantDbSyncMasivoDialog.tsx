import { Play, CheckCircle2, XCircle, Clock, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'syncMasivoItemsFiltrados' | 'iniciarSyncMasivo' | 'cancelarSyncMasivo' | 'cerrarDlgSyncMasivo' | 'dlgSyncMasivo' | 'syncMasivoTarget' | 'syncMasivoItems' | 'syncMasivoBusqueda' | 'setSyncMasivoBusqueda' | 'syncMasivoSeleccionadas' | 'setSyncMasivoSeleccionadas' | 'syncMasivoRunning'>;

/** Sección de Conexiones de BD por Tenant (TenantDbSyncMasivoDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbSyncMasivoDialog({ syncMasivoItemsFiltrados, iniciarSyncMasivo, cancelarSyncMasivo, cerrarDlgSyncMasivo, dlgSyncMasivo, syncMasivoTarget, syncMasivoItems, syncMasivoBusqueda, setSyncMasivoBusqueda, syncMasivoSeleccionadas, setSyncMasivoSeleccionadas, syncMasivoRunning }: Props) {
  return (
      <Dialog open={dlgSyncMasivo} onOpenChange={(open) => { if (!open) cerrarDlgSyncMasivo(); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Play className="h-5 w-5" />
              Sincronizar todo — {syncMasivoTarget?.poolName || syncMasivoTarget?.dbName}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Ejecuta el sync manual de cada colección guardada, una por una, con su propia conexión origen, modo y filtro.
              {' '}Un fallo en una colección no detiene a las demás. Marca las colecciones que quieras incluir en esta corrida (o el check del encabezado para todas).
            </p>

            {syncMasivoItems.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={syncMasivoBusqueda}
                  onChange={(e) => setSyncMasivoBusqueda(e.target.value)}
                  placeholder="Buscar coleccion por nombre..."
                  className="h-8 pl-8 text-sm"
                />
              </div>
            )}

            <div className="max-h-[50vh] overflow-y-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={syncMasivoItemsFiltrados.length > 0
                          && syncMasivoItemsFiltrados.every((item) => syncMasivoSeleccionadas.has(item.coleccion))}
                        onCheckedChange={(checked) => {
                          setSyncMasivoSeleccionadas((prev) => {
                            const next = new Set(prev);
                            syncMasivoItemsFiltrados.forEach((item) => {
                              if (checked) next.add(item.coleccion);
                              else next.delete(item.coleccion);
                            });
                            return next;
                          });
                        }}
                        aria-label="Seleccionar todas las colecciones visibles"
                      />
                    </TableHead>
                    <TableHead>Colección</TableHead>
                    <TableHead>Modo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Detalle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {syncMasivoItemsFiltrados.map((item, idx) => (
                    <TableRow key={`${item.coleccion || 'sin-nombre'}-${idx}`}>
                      <TableCell>
                        <Checkbox
                          checked={syncMasivoSeleccionadas.has(item.coleccion)}
                          onCheckedChange={(checked) => {
                            setSyncMasivoSeleccionadas((prev) => {
                              const next = new Set(prev);
                              if (checked) next.add(item.coleccion);
                              else next.delete(item.coleccion);
                              return next;
                            });
                          }}
                          aria-label={`Seleccionar ${item.coleccion}`}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-sm">{item.coleccion}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">{item.modo}</Badge>
                      </TableCell>
                      <TableCell>
                        {item.estado === 'pendiente' && (
                          <span className="flex items-center gap-1 text-muted-foreground text-xs">
                            <Clock className="w-3 h-3" /> Pendiente
                          </span>
                        )}
                        {item.estado === 'en-proceso' && (
                          <span className="flex items-center gap-1 text-warning text-xs">
                            <Loader2 className="w-3 h-3 animate-spin" /> Sincronizando
                          </span>
                        )}
                        {item.estado === 'ok' && (
                          <span className="flex items-center gap-1 text-success text-xs">
                            <CheckCircle2 className="w-3 h-3" /> Listo
                          </span>
                        )}
                        {item.estado === 'error' && (
                          <span className="flex items-center gap-1 text-destructive text-xs">
                            <XCircle className="w-3 h-3" /> Error
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {item.estado === 'ok' && `${item.copiados ?? 0} documentos`}
                        {item.estado === 'error' && <span className="text-destructive">{item.error}</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <p className="text-xs text-muted-foreground">
              {syncMasivoItems.filter(i => i.estado === 'ok').length} listas,{' '}
              {syncMasivoItems.filter(i => i.estado === 'error').length} con error,{' '}
              {syncMasivoItems.filter(i => i.estado === 'pendiente').length} pendientes de {syncMasivoItems.length} colecciones
              {' · '}{syncMasivoSeleccionadas.size} seleccionadas para esta corrida
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={cerrarDlgSyncMasivo}>
              Cerrar
            </Button>
            {syncMasivoRunning && (
              <Button variant="outline" onClick={cancelarSyncMasivo} title="Detiene el proceso; lo ya sincronizado no se revierte">
                Cancelar sincronización
              </Button>
            )}
            <Button
              disabled={syncMasivoRunning || syncMasivoSeleccionadas.size === 0}
              onClick={() => void iniciarSyncMasivo()}
            >
              {syncMasivoRunning
                ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                : <Play className="w-4 h-4 mr-2" />
              }
              Iniciar sincronización ({syncMasivoSeleccionadas.size})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
