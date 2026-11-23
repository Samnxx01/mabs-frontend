import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Database, DatabaseZap, Eye, EyeOff, Layers, Loader2, Plus, SearchCode, ShieldCheck } from 'lucide-react';
import { toSlug, MIGRATION_BADGE } from '../../hooks/contenedorParametrizacionTipos';
import { migBadgeFor } from './ContenedorPartes';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorParametrizarDbDialog); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorParametrizarDbDialog({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { handleMigrar, handlePTenantChange, handlePContenedorChange, pDescubrirBases, pGuardarConexion, pCrearContenedor, pTenantsParametrizados, pConfigPorContenedor, tenants, dominios, migrando, dialogParametrizar, setDialogParametrizar, pTenantId, pContenedores, pContenedor, pConfigDb, pFormDb, setPFormDb, pMostrarUri, setPMostrarUri, pBases, pCargando, pDescubriendo, pGuardando, pNombreNuevo, setPNombreNuevo, pSlugNuevo, setPSlugNuevo, pSlugManualNuevo, setPSlugManualNuevo, pDominioNuevo, setPDominioNuevo, pCreandoNuevo } = estado;
  return (
      <Dialog open={dialogParametrizar} onOpenChange={setDialogParametrizar}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-success" />
              Parametrizar Conexión BD
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-1">

            {/* SELECT Tenant */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">
                Tenant <span className="text-destructive">*</span>
              </Label>
              {pCargando && !pTenantId ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground h-9">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Cargando…
                </div>
              ) : (
                <Select value={pTenantId} onValueChange={handlePTenantChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un tenant…" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((t) => {
                      const parametrizado = pTenantsParametrizados.has(t.iud);
                      return (
                        <SelectItem key={t.iud} value={t.iud}>
                          <span className="flex items-center gap-2">
                            {parametrizado
                              ? <Database className="w-3.5 h-3.5 text-success flex-shrink-0" />
                              : <DatabaseZap className="w-3.5 h-3.5 text-warning flex-shrink-0" />}
                            <span>{t.corporativo?.razon_social || t.corporativo?.titulo || t.iud}</span>
                            {t.corporativo?.nit_ruc_rtn && (
                              <span className="text-xs text-muted-foreground">— {t.corporativo.nit_ruc_rtn}</span>
                            )}
                            {parametrizado && (
                              <span className="ml-auto text-xs text-success font-medium">BD activa</span>
                            )}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
              <p className="text-xs text-muted-foreground">
                <Database className="w-3 h-3 inline text-success mr-1" />BD activa = ya tiene conexión configurada ·
                <DatabaseZap className="w-3 h-3 inline text-warning mx-1" />sin conexión
              </p>
            </div>

            {/* SELECT Contenedor (aparece al seleccionar tenant) */}
            {pTenantId && (
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">
                  Contenedor <span className="text-destructive">*</span>
                </Label>
                {pCargando && pContenedores.length === 0 ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground h-9">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Cargando contenedores…
                  </div>
                ) : pContenedores.length === 0 ? (
                  /* ── Creación inline cuando no hay contenedores ── */
                  <div className="border border-dashed border-gray-300 rounded-lg p-4 space-y-3 bg-muted">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                      <Layers className="w-4 h-4 text-primary" />
                      Sin contenedores — crea el primero para este tenant
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1 col-span-2">
                        <Label className="text-xs text-muted-foreground">Nombre <span className="text-destructive">*</span></Label>
                        <Input
                          placeholder="Ej. Producción Principal"
                          value={pNombreNuevo}
                          onChange={(e) => {
                            setPNombreNuevo(e.target.value);
                            if (!pSlugManualNuevo) setPSlugNuevo(toSlug(e.target.value));
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Slug</Label>
                        <Input
                          placeholder="produccion-principal"
                          value={pSlugNuevo}
                          onChange={(e) => { setPSlugManualNuevo(true); setPSlugNuevo(e.target.value); }}
                          className="font-mono text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Dominio API <span className="text-destructive">*</span></Label>
                        <Select value={pDominioNuevo} onValueChange={setPDominioNuevo}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona…" />
                          </SelectTrigger>
                          <SelectContent>
                            {dominios.filter((d) => d.estadoDominio).map((d) => {
                              const id = d.iud || d._id || '';
                              return (
                                <SelectItem key={id} value={id}>
                                  {d.dominio}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      onClick={pCrearContenedor}
                      disabled={pCreandoNuevo || !pNombreNuevo.trim() || !pDominioNuevo}
                      className="w-full bg-primary hover:bg-primary text-button-foreground"
                    >
                      {pCreandoNuevo
                        ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creando…</>
                        : <><Plus className="w-4 h-4 mr-2" />Crear contenedor y configurar BD</>}
                    </Button>
                  </div>
                ) : (
                  <Select value={pContenedor?.iud ?? ''} onValueChange={handlePContenedorChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un contenedor…" />
                    </SelectTrigger>
                    <SelectContent>
                      {pContenedores.map((c) => {
                        const cfg = pConfigPorContenedor.get(c.iud);
                        return (
                          <SelectItem key={c.iud} value={c.iud}>
                            <span className="flex items-center gap-2">
                              {cfg
                                ? <Database className="w-3 h-3 text-success flex-shrink-0" />
                                : <DatabaseZap className="w-3 h-3 text-warning flex-shrink-0" />}
                              <span style={{ paddingLeft: `${(c.nivel - 1) * 12}px` }}>
                                {c.nivel > 1 ? '└ ' : ''}{c.nombre}
                              </span>
                              {cfg && (
                                <span className="text-xs text-muted-foreground font-mono">({cfg.dbName})</span>
                              )}
                              {cfg && (
                                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${MIGRATION_BADGE[cfg.migrationStatus].cls}`}>
                                  {MIGRATION_BADGE[cfg.migrationStatus].label}
                                </span>
                              )}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}

            {/* Formulario de conexión (aparece al seleccionar contenedor) */}
            {pContenedor && (
              <>
                <Separator />

                {/* Estado actual si ya existe config */}
                {pConfigDb && (
                  <div className="flex items-center justify-between bg-success/10 border border-success/20 rounded-lg px-4 py-2.5 text-sm">
                    <div className="space-y-0.5">
                      <p className="font-medium text-success">{pConfigDb.dbName}</p>
                      <p className="text-xs text-success">Pool: {pConfigDb.poolName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {migBadgeFor(pConfigDb.migrationStatus)}
                      {pConfigDb.migrationStatus !== 'completada' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => handleMigrar(pConfigDb)}
                          disabled={migrando === pConfigDb.iud}
                        >
                          {migrando === pConfigDb.iud
                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : <><ShieldCheck className="w-3.5 h-3.5 mr-1" />Migrar</>}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Pool name */}
                <div className="space-y-1.5">
                  <Label className="text-sm">Pool name <span className="text-destructive">*</span></Label>
                  <Input
                    placeholder="ej. tenant-prod-pool"
                    value={pFormDb.poolName}
                    onChange={(e) => setPFormDb((p) => ({ ...p, poolName: e.target.value }))}
                  />
                </div>

                {/* MongoDB URI */}
                <div className="space-y-1.5">
                  <Label className="text-sm">MongoDB URI <span className="text-destructive">*</span></Label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={pMostrarUri ? 'text' : 'password'}
                        placeholder="mongodb+srv://user:pass@cluster.mongodb.net"
                        value={pFormDb.mongoUri}
                        onChange={(e) => setPFormDb((p) => ({ ...p, mongoUri: e.target.value }))}
                        className="pr-9 font-mono text-sm"
                      />
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground"
                        onClick={() => setPMostrarUri((v) => !v)}
                      >
                        {pMostrarUri ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={pDescubrirBases}
                      disabled={pDescubriendo || !pFormDb.mongoUri.trim()}
                      title="Descubrir BDs disponibles"
                    >
                      {pDescubriendo
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <SearchCode className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                {/* DB Name */}
                <div className="space-y-1.5">
                  <Label className="text-sm">Nombre de BD <span className="text-destructive">*</span></Label>
                  {pBases.length > 0 ? (
                    <Select value={pFormDb.dbName} onValueChange={(v) => setPFormDb((p) => ({ ...p, dbName: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona una base de datos…" />
                      </SelectTrigger>
                      <SelectContent>
                        {pBases.map((b) => (
                          <SelectItem key={b} value={b}>
                            <span className="font-mono text-sm">{b}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      placeholder="mi-tenant-db"
                      value={pFormDb.dbName}
                      onChange={(e) => setPFormDb((p) => ({ ...p, dbName: e.target.value }))}
                      className="font-mono"
                    />
                  )}
                  <p className="text-xs text-muted-foreground">
                    {pBases.length > 0
                      ? 'Selecciona de las BDs descubiertas en el cluster.'
                      : 'O usa el botón de descubrimiento (lupa) para ver las BDs disponibles.'}
                  </p>
                </div>

                {/* URL Base */}
                <div className="space-y-1.5">
                  <Label className="text-sm">URL base (opcional)</Label>
                  <Input
                    type="url"
                    placeholder="https://api.tenant.com"
                    value={pFormDb.urlBase}
                    onChange={(e) => setPFormDb((p) => ({ ...p, urlBase: e.target.value }))}
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogParametrizar(false)} disabled={pGuardando}>
              Cancelar
            </Button>
            <Button
              onClick={pGuardarConexion}
              disabled={pGuardando || !pContenedor || !pFormDb.mongoUri.trim() || !pFormDb.dbName.trim()}
              className="bg-success hover:bg-success text-button-foreground"
            >
              {pGuardando
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Conectando…</>
                : pConfigDb ? 'Actualizar conexión' : 'Guardar conexión'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
