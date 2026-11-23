import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Database, Eye, EyeOff, Loader2, SearchCode, ShieldCheck } from 'lucide-react';
import { migBadgeFor } from './ContenedorPartes';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorConexionDbDialog); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorConexionDbDialog({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { descubrirBases, guardarConexionDb, handleMigrar, otrasConfigs, guardandoDb, descubriendo, migrando, dialogDb, setDialogDb, contenedorDb, configDb, formDb, setFormDb, mostrarUri, setMostrarUri, basesDescubiertas } = estado;
  return (
      <Dialog open={dialogDb} onOpenChange={setDialogDb}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-success" />
              Conexión BD — {contenedorDb?.nombre}
            </DialogTitle>
          </DialogHeader>

          {/* Resumen de estado si ya existe config */}
          {configDb && (
            <div className="flex items-center justify-between bg-muted border rounded-lg px-4 py-2 text-sm">
              <div className="space-y-0.5">
                <p className="font-medium text-foreground">{configDb.dbName}</p>
                <p className="text-xs text-muted-foreground">Pool: {configDb.poolName}</p>
              </div>
              <div className="flex items-center gap-2">
                {migBadgeFor(configDb.migrationStatus)}
                {configDb.migrationStatus !== 'completada' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMigrar(configDb)}
                    disabled={migrando === configDb.iud}
                  >
                    {migrando === configDb.iud
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : <><ShieldCheck className="w-3.5 h-3.5 mr-1" />Migrar</>}
                  </Button>
                )}
              </div>
            </div>
          )}

          <Separator />

          <div className="space-y-4 py-1">
            {/* Pool name */}
            <div className="space-y-1.5">
              <Label>Pool name <span className="text-destructive">*</span></Label>
              <Input
                placeholder="ej. tenant-prod-pool"
                value={formDb.poolName}
                onChange={(e) => setFormDb((p) => ({ ...p, poolName: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">Identificador único del pool de conexiones para este contenedor.</p>
            </div>

            {/* mongoUri */}
            <div className="space-y-1.5">
              <Label>MongoDB URI <span className="text-destructive">*</span></Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type={mostrarUri ? 'text' : 'password'}
                    placeholder="mongodb+srv://user:pass@cluster.mongodb.net"
                    value={formDb.mongoUri}
                    onChange={(e) => setFormDb((p) => ({ ...p, mongoUri: e.target.value }))}
                    className="pr-9 font-mono text-sm"
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground"
                    onClick={() => setMostrarUri((v) => !v)}
                  >
                    {mostrarUri ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={descubrirBases}
                  disabled={descubriendo || !formDb.mongoUri.trim()}
                  title="Descubrir BDs disponibles en el cluster"
                >
                  {descubriendo
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <SearchCode className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* DB Name */}
            <div className="space-y-1.5">
              <Label>Nombre de BD <span className="text-destructive">*</span></Label>
              {basesDescubiertas.length > 0 ? (
                <Select
                  value={formDb.dbName}
                  onValueChange={(v) => setFormDb((p) => ({ ...p, dbName: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una base de datos…" />
                  </SelectTrigger>
                  <SelectContent>
                    {basesDescubiertas.map((b) => (
                      <SelectItem key={b} value={b}>
                        <span className="font-mono text-sm">{b}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  placeholder="mi-tenant-db"
                  value={formDb.dbName}
                  onChange={(e) => setFormDb((p) => ({ ...p, dbName: e.target.value }))}
                  className="font-mono"
                />
              )}
              <p className="text-xs text-muted-foreground">
                {basesDescubiertas.length > 0
                  ? 'Selecciona de las BDs descubiertas en el cluster.'
                  : 'O usa el botón de descubrimiento para ver las BDs disponibles en el cluster.'}
              </p>
            </div>

            {/* URL Base */}
            <div className="space-y-1.5">
              <Label>URL base (opcional)</Label>
              <Input
                type="url"
                placeholder="https://api.tenant.com"
                value={formDb.urlBase}
                onChange={(e) => setFormDb((p) => ({ ...p, urlBase: e.target.value }))}
              />
            </div>

            {/* Config padre */}
            {otrasConfigs.length > 0 && (
              <div className="space-y-1.5">
                <Label>Config BD padre (opcional)</Label>
                <Select
                  value={formDb.parentTenantDbConfigId || '__ninguno__'}
                  onValueChange={(v) => setFormDb((p) => ({ ...p, parentTenantDbConfigId: v === '__ninguno__' ? '' : v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sin padre" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ninguno__">— Sin padre</SelectItem>
                    {otrasConfigs.map((c) => (
                      <SelectItem key={c.iud} value={c.iud}>
                        <span className="font-mono text-xs">{c.dbName}</span>
                        <span className="text-xs text-muted-foreground ml-1">({c.poolName})</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Backup replica DB name (solo si hay padre seleccionado) */}
            {formDb.parentTenantDbConfigId && formDb.parentTenantDbConfigId !== '__ninguno__' && (
              <div className="space-y-1.5">
                <Label>BD de réplica/backup en cluster padre (opcional)</Label>
                <Input
                  placeholder="backup-tenant-db"
                  value={formDb.backupReplicaDbName}
                  onChange={(e) => setFormDb((p) => ({ ...p, backupReplicaDbName: e.target.value }))}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Nombre de la BD en el cluster del <strong>padre</strong> donde se replica esta BD como backup.
                  No puede coincidir con la BD operativa del padre.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogDb(false)} disabled={guardandoDb}>
              Cancelar
            </Button>
            <Button
              onClick={guardarConexionDb}
              disabled={guardandoDb}
              className="bg-success hover:bg-success text-button-foreground"
            >
              {guardandoDb
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Conectando…</>
                : configDb ? 'Actualizar conexión' : 'Guardar conexión'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
