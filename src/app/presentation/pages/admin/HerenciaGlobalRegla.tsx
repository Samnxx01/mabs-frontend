import Precarga from '@/app/presentation/components/common/Precarga';
import type React from 'react';
import { Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useHerenciaGlobalRegla } from '@/app/hooks/admin/useHerenciaGlobalRegla';


/**
 * Herencia global por regla: el techo de vistas/acciones lo define la regla global del
 * Tenant Global (colección reglasGlobales), sin depender de la herencia del SuperAdmin.
 */
const HerenciaGlobalRegla: React.FC = () => {
  const {
    tenants,
    tenantId,
    setTenantId,
    catalogo,
    loadingTenants,
    loadingCatalogo,
    modo,
    setModo,
    usuarioId,
    vistasSel,
    setVistasSel,
    accionesSel,
    setAccionesSel,
    busqueda,
    setBusqueda,
    saving,
    deleting,
    usuarioActual,
    asignacionActual,
    habilitado,
    seleccionarUsuario,
    alternar,
    vistasVisibles,
    guardar,
    desactivar,
    sinRegla,
  } = useHerenciaGlobalRegla();

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" /> Herencia global por regla
            </span>
            <RealtimeBadge />
          </CardTitle>
          <p className="text-sm text-foreground/80">
            El techo de vistas y acciones lo define la regla global del Tenant Global; no depende de la herencia del SuperAdmin.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="max-w-md space-y-1">
            <label className="text-sm font-semibold">Tenant global</label>
            {loadingTenants ? (
              <Precarga variante="seccion" mensaje="Cargando" />
            ) : (
              <Select value={tenantId} onValueChange={setTenantId}>
                <SelectTrigger><SelectValue placeholder="Selecciona un tenant global" /></SelectTrigger>
                <SelectContent>
                  {tenants.map((tenant) => (
                    <SelectItem key={tenant.id} value={tenant.id}>{tenant.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold">Aplicar a</label>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant={modo === 'TENANT' ? 'default' : 'outline'} onClick={() => setModo('TENANT')}>
                Todo el tenant
              </Button>
              <Button type="button" size="sm" variant={modo === 'USUARIO' ? 'default' : 'outline'} onClick={() => setModo('USUARIO')}>
                Un usuario
              </Button>
            </div>
            <p className="text-xs text-foreground/70">
              {modo === 'TENANT'
                ? 'Un solo marco para el tenant global: lo heredan todos sus usuarios que no tengan una herencia propia.'
                : 'Herencia propia de un usuario; tiene prioridad sobre el marco del tenant.'}
            </p>
          </div>

          {sinRegla && (
            <div className="rounded-lg border border-border bg-background p-3 text-sm">
              Este tenant global no tiene una regla global activa. Créala en «Crear TG reglas» para poder asignar permisos.
            </div>
          )}
        </CardContent>
      </Card>

      {loadingCatalogo && (
        <Precarga variante="seccion" mensaje="Cargando regla global" />
      )}

      {catalogo && !loadingCatalogo && (
        <div className={`grid gap-4 ${modo === 'USUARIO' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {modo === 'USUARIO' && (
          <Card>
            <CardHeader><CardTitle className="text-base">Usuarios del tenant</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {catalogo.usuarios.length === 0 && (
                <p className="text-sm italic text-foreground/70">
                  Este tenant global no tiene usuarios activos. Crea primero un usuario del tenant global
                  (Gobernanza → Tenant Global) para poder asignarle herencia.
                </p>
              )}
              {catalogo.usuarios.map((usuario) => (
                <button
                  key={usuario.id}
                  type="button"
                  onClick={() => seleccionarUsuario(usuario)}
                  className={`w-full rounded-lg border p-2 text-left text-sm ${
                    usuario.id === usuarioId ? 'border-accent bg-background' : 'border-border bg-card'
                  }`}
                >
                  <div className="font-medium">{usuario.nombre || usuario.correo}</div>
                  {usuario.nombre && <div className="text-xs">{usuario.correo}</div>}
                  <div className="mt-1 text-xs text-foreground/70">
                    {usuario.asignacion
                      ? `${usuario.asignacion.vistas.length} vistas · ${usuario.asignacion.acciones.length} acciones`
                      : 'Sin herencia global'}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-base">
                Vistas permitidas
                <span className="flex gap-1">
                  <Button type="button" size="sm" variant="outline" disabled={!habilitado}
                    onClick={() => setVistasSel(new Set(vistasVisibles.map((vista) => vista.id)))}>Todas</Button>
                  <Button type="button" size="sm" variant="outline" disabled={!habilitado}
                    onClick={() => setVistasSel(new Set())}>Ninguna</Button>
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Input placeholder="Buscar vista o ruta" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              {catalogo.vistas.length === 0 && (
                <p className="text-sm italic text-foreground/70">La regla global no tiene vistas.</p>
              )}
              <div className="max-h-96 space-y-1 overflow-y-auto">
                {vistasVisibles.map((vista) => (
                  <label key={vista.id} className="flex cursor-pointer items-start gap-2 rounded border border-border bg-background p-2 text-sm">
                    <Checkbox
                      checked={vistasSel.has(vista.id)}
                      disabled={!habilitado}
                      onCheckedChange={() => alternar(setVistasSel, vista.id)}
                    />
                    <span>
                      <span className="font-medium">{vista.name || vista.path}</span>
                      {vista.path && <span className="block text-xs text-foreground/70">{vista.path}</span>}
                    </span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Acciones permitidas</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                {catalogo.acciones.map((accion) => (
                  <label key={accion.id} className="flex cursor-pointer items-center gap-2 rounded border border-border bg-background p-2 text-sm">
                    <Checkbox
                      checked={accionesSel.has(accion.id)}
                      disabled={!habilitado}
                      onCheckedChange={() => alternar(setAccionesSel, accion.id)}
                    />
                    <span className="font-medium">{accion.method}</span>
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={() => void guardar()} disabled={!habilitado || saving || deleting}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Guardar herencia
                </Button>
                {asignacionActual && (
                  <>
                    <Button type="button" variant="destructive" onClick={() => void desactivar()} disabled={saving || deleting}>
                      {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                      Desactivar
                    </Button>
                    <AuditoriaCrudButton
                      compact={false}
                      entidad="HERENCIA_GLOBAL"
                      entidadId={asignacionActual.id}
                      titulo={modo === 'TENANT'
                        ? 'Auditoría de la herencia global del tenant'
                        : `Auditoría de la herencia de ${usuarioActual?.correo ?? 'usuario'}`}
                    />
                  </>
                )}
              </div>
              {modo === 'USUARIO' && !usuarioId && (
                <p className="text-xs text-foreground/70">
                  {catalogo.usuarios.length === 0
                    ? 'No hay usuarios en este tenant global: usa «Todo el tenant» o crea un usuario primero.'
                    : 'Selecciona un usuario de la lista para editar su herencia.'}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default HerenciaGlobalRegla;
