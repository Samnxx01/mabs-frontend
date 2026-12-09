import { toast } from 'react-toastify';
import { Database, Plus, RefreshCw, Loader2, ChevronDown, Eye, EyeOff, Pencil } from 'lucide-react';
import { tenantDbService } from '../../../../../services/tenantDbService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { getConfigJerarquiaLabel, FORM_VACIO } from '../../hooks/tenantDbManagerTipos';
import { ContenedorSelect } from './TenantDbPartes';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'handleGuardarConexion' | 'handleAbrirParametrizacion' | 'handleSeleccionarEmpresa' | 'handleSeleccionarContenedor' | 'configsPadreDelContenedor' | 'debeOcultarSelectorPadre' | 'contenedorSeleccionadoActual' | 'saving' | 'dlgConexion' | 'setDlgConexion' | 'form' | 'setForm' | 'showUri' | 'setShowUri' | 'dialogoConexionModo' | 'setDialogoConexionModo' | 'setConfigEditando' | 'dbOptions' | 'setDbOptions' | 'dbLoading' | 'setDbLoading' | 'dbModoNueva' | 'setDbModoNueva' | 'esSuperAdmin' | 'tenantsDisponibles' | 'tenantsLoading' | 'contenedoresPorTenant' | 'contenedoresVisibles'>;

/** Sección de Conexiones de BD por Tenant (TenantDbConexionDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbConexionDialog({ handleGuardarConexion, handleAbrirParametrizacion, handleSeleccionarEmpresa, handleSeleccionarContenedor, configsPadreDelContenedor, debeOcultarSelectorPadre, contenedorSeleccionadoActual, saving, dlgConexion, setDlgConexion, form, setForm, showUri, setShowUri, dialogoConexionModo, setDialogoConexionModo, setConfigEditando, dbOptions, setDbOptions, dbLoading, setDbLoading, dbModoNueva, setDbModoNueva, esSuperAdmin, tenantsDisponibles, tenantsLoading, contenedoresPorTenant, contenedoresVisibles }: Props) {
  return (
      <Dialog open={dlgConexion} onOpenChange={(open) => {
        setDlgConexion(open);
        if (!open) {
          setDialogoConexionModo('crear');
          setConfigEditando(null);
          setForm(FORM_VACIO);
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              {dialogoConexionModo === 'editar' ? 'Editar conexión de BD' : 'Registrar conexión de BD'}
            </DialogTitle>
            {dialogoConexionModo === 'editar' && (
              <p className="text-sm text-muted-foreground">
                Se cargaron los datos ya parametrizados. Cambia solo lo que necesites: lo demás se conserva tal como está guardado.
              </p>
            )}
          </DialogHeader>

          <div className="space-y-4 py-2">

            {/* Empresa — lista perfilesCorporativos (todos los estados) */}
            <div className="space-y-2">
              <Label htmlFor="tenant-select">Empresa {dialogoConexionModo !== 'editar' && <span className="text-destructive">*</span>}</Label>
              <div className="flex gap-2">
                <select
                  id="tenant-select"
                  className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 flex-1"
                  value={form.corporativoId}
                  onChange={e => handleSeleccionarEmpresa(e.target.value)}
                  disabled={tenantsLoading}
                >
                  <option value="">Selecciona una empresa...</option>
                  {tenantsDisponibles.map((t, idx) => (
                    <option key={t.corporativo?.iud ?? t.iud ?? `tenant-${idx}`} value={t.corporativo?.iud ?? ''}>
                      {t.corporativo?.razon_social ?? `Empresa ${t.iud.slice(0, 8)}...`}
                      {!t.estado ? ' (inactivo)' : ''}
                    </option>
                  ))}
                </select>
                {form.corporativoId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const t = tenantsDisponibles.find(x => x.corporativo?.iud === form.corporativoId);
                      if (t) handleAbrirParametrizacion(t);
                    }}
                    title="Parametrizar contenedores"
                    disabled={false}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Selecciona la empresa propietaria de esta conexión de BD.
              </p>
            </div>

            {dialogoConexionModo === 'editar' && (
              <div className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                Se cargó una conexión temporal para edición protegida. Esta acción requiere scope tenantSuperAdmin.
              </div>
            )}

            {/* Seleccionar Contenedor Parametrizado */}
            {form.corporativoId && (
              <ContenedorSelect
                corporativoId={form.corporativoId}
                contenedorId={form.contenedorId}
                tenantsDisponibles={tenantsDisponibles}
                contenedoresPorTenant={contenedoresPorTenant}
                contenedoresVisibles={contenedoresVisibles}
                usarVistaGlobal={esSuperAdmin}
                disabled={false}
                onSelect={handleSeleccionarContenedor}
              />
            )}

            {form.corporativoId && !debeOcultarSelectorPadre && (
              <div className="space-y-2">
                <Label htmlFor="parent-config-select">Conexión padre</Label>
                <select
                  id="parent-config-select"
                  className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 w-full"
                  value={form.parentTenantDbConfigId || ''}
                  onChange={e => setForm(f => ({ ...f, parentTenantDbConfigId: e.target.value }))}
                >
                  {configsPadreDelContenedor.length === 0 && (
                    <option value="">Crear como nodo raíz ({contenedorSeleccionadoActual?.secuencia ?? 'auto'})</option>
                  )}
                  {configsPadreDelContenedor.map((cfg, idx) => (
                    <option key={cfg.iud || cfg.dbName || `cfg-padre-${idx}`} value={cfg.iud}>
                      {getConfigJerarquiaLabel(cfg)}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  {configsPadreDelContenedor.length === 0
                    ? 'Si no existe un padre, esta conexión se guardará como nodo raíz.'
                    : 'Si eliges una conexión padre, la nueva secuencia se guardará como subnodo en tenantdbconfigs.'}
                </p>
              </div>
            )}

            {form.corporativoId && form.parentTenantDbConfigId && (
              <div className="space-y-2 rounded-md border border-dashed px-3 py-2">
                <Label htmlFor="backupReplicaDbName">BD backup / réplica (cluster del padre)</Label>
                <Input
                  id="backupReplicaDbName"
                  placeholder="ej: backup-hijo-empresa-x"
                  value={form.backupReplicaDbName ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, backupReplicaDbName: e.target.value }))}
                  className="font-mono text-sm"
                  disabled={false}
                />
                <p className="text-xs text-muted-foreground">
                  Misma URI Mongo que la conexión <strong>padre</strong>, pero <strong>otro nombre de base</strong>. Ahí el cron y la API copian los datos del hijo sin modificar la BD operativa del padre.
                </p>
              </div>
            )}

            {/* Nombre del pool */}
            <div className="space-y-1">
              <Label htmlFor="poolName">Nombre del pool <span className="text-destructive">*</span></Label>
              <Input
                id="poolName"
                placeholder="Ej: ACME-Producción, Hotel-Master, Pixel-Dev"
                value={form.poolName}
                  onChange={e => setForm(f => ({ ...f, poolName: e.target.value }))}
                  disabled={false}
              />
              <p className="text-xs text-muted-foreground">
                Identificador descriptivo para esta conexión en el pool.
              </p>
            </div>

            {/* Cadena de conexión */}
            <div className="space-y-1">
              <Label htmlFor="mongoUri">
                Cadena de conexión (MongoDB URI) {dialogoConexionModo !== 'editar' && <span className="text-destructive">*</span>}
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="mongoUri"
                    type={showUri ? 'text' : 'password'}
                    placeholder="mongodb+srv://usuario:contraseña@cluster.mongodb.net/"
                    value={form.mongoUri}
                    onChange={e => {
                      setForm(f => ({ ...f, mongoUri: e.target.value }));
                      setDbOptions([]);
                      setDbModoNueva(false);
                    }}
                    className="pr-10"
                    disabled={false}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowUri(v => !v)}
                    disabled={false}
                  >
                    {showUri ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!form.mongoUri.trim() || dbLoading}
                  onClick={async () => {
                    setDbLoading(true);
                    try {
                      const res = await tenantDbService.listarBasesDatos(
                        form.mongoUri.trim(),
                        form.corporativoId || undefined
                      );
                      const dbs = res.databases ?? [];
                      setDbOptions(dbs);
                      setDbModoNueva(false);
                      setForm(f => ({
                        ...f,
                        dbName: '',
                        poolName: f.poolName || res.poolName || '',
                      }));
                      if (res.fuentePool) {
                        toast.success('Usando conexión del pool activo');
                      }
                    } catch (err: any) {
                      toast.error(err?.message ?? 'No se pudo conectar al cluster. Verifica la URI.');
                    } finally {
                      setDbLoading(false);
                    }
                  }}
                  title="Consultar bases de datos del cluster"
                >
                  {dbLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* Nombre de la BD */}
            <div className="space-y-1">
              <Label htmlFor="dbName">Nombre de la base de datos <span className="text-destructive">*</span></Label>
              {dbOptions.length > 0 && !dbModoNueva ? (
                <div className="flex gap-2">
                  <select
                    id="dbName"
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 flex-1"
                    value={form.dbName}
                    onChange={e => setForm(f => ({ ...f, dbName: e.target.value }))}
                    disabled={false}
                  >
                    <option value="">Selecciona una base de datos...</option>
                    {dbOptions.map(db => (
                      <option key={db} value={db}>{db}</option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => { setDbModoNueva(true); setForm(f => ({ ...f, dbName: '' })); }}
                    disabled={false}
                    title="Crear nueva base de datos"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    id="dbName"
                    placeholder="empresa-acme-produccion"
                    value={form.dbName}
                    onChange={e => setForm(f => ({ ...f, dbName: e.target.value }))}
                    className="flex-1"
                    disabled={false}
                  />
                  {dbOptions.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => { setDbModoNueva(false); setForm(f => ({ ...f, dbName: '' })); }}
                      disabled={false}
                      title="Volver a seleccionar"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              )}
              {dbOptions.length === 0 && !dbLoading && (
                <p className="text-xs text-muted-foreground">
                  Haz clic en <RefreshCw className="inline w-3 h-3" /> para consultar las BDs del cluster.
                </p>
              )}
            </div>

            {/* URL parametrizada (auto-llenada) */}
            <div className="space-y-1">
              <Label htmlFor="urlBase">URL parametrizada del tenant</Label>
              <Input
                id="urlBase"
                placeholder="https://acme.tuapp.com"
                value={form.urlBase}
                onChange={e => setForm(f => ({ ...f, urlBase: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                Auto-llenada desde el contenedor parametrizado. Se usa para enrutamiento y configuración de dominio.
              </p>
            </div>

            {/* Migración de esquemas: solo si se pide; guardar por sí solo no toca la estructura de la BD */}
            <div className="flex items-center justify-between gap-3 rounded-md border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="migrarEsquemas" className="text-sm">Migrar esquemas al guardar</Label>
                <p className="text-xs text-muted-foreground">
                  Crea colecciones e índices en la BD del tenant. Déjalo apagado para solo guardar y conectar.
                </p>
              </div>
              <Switch
                id="migrarEsquemas"
                checked={form.migrar === true}
                onCheckedChange={v => setForm(f => ({ ...f, migrar: v }))}
              />
            </div>

            <div className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">¿Qué ocurre al guardar?</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Se abre la conexión al MongoDB del tenant.</li>
                <li>{form.migrar === true ? 'Se migran los esquemas (colecciones e índices) a esa base.' : 'No se migra ningún esquema.'}</li>
                <li>La cadena de conexión no se expone en respuestas futuras.</li>
              </ul>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDlgConexion(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGuardarConexion} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : dialogoConexionModo === 'editar' ? <Pencil className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
              {dialogoConexionModo === 'editar' ? 'Actualizar conexión' : 'Guardar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
