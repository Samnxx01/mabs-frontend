import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { apiFetch } from '@/app/services/api';
import { GOBERNANZA_BROWSER_EVENT, HERENCIA_GLOBAL_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const API = '/api/config/permisos/herencia-global';

interface TenantGlobalOpcion {
  id: string;
  label: string;
}

interface VistaCatalogo {
  id: string;
  name?: string;
  path?: string;
}

interface AccionCatalogo {
  id: string;
  method: string;
  etiquetas?: unknown;
}

interface AsignacionUsuario {
  id: string;
  vistas: string[];
  acciones: string[];
  fechaAsignacion?: string | null;
}

interface UsuarioTenantGlobal {
  id: string;
  correo: string;
  nombre?: string | null;
  rol?: string | null;
  asignacion: AsignacionUsuario | null;
}

interface CatalogoHerenciaGlobal {
  tenantGlobal: string;
  reglaGlobal: { total: number; referenciaId: string | null };
  /** Marco por tenant: aplica a todos los usuarios del TG sin herencia propia. */
  tenantAsignacion: AsignacionUsuario | null;
  vistas: VistaCatalogo[];
  acciones: AccionCatalogo[];
  usuarios: UsuarioTenantGlobal[];
}

const mensajeError = (error: unknown, porDefecto: string): string =>
  (error as { message?: string })?.message || porDefecto;

/**
 * Herencia global por regla: el techo de vistas/acciones lo define la regla global del
 * Tenant Global (colección reglasGlobales), sin depender de la herencia del SuperAdmin.
 */
const HerenciaGlobalRegla: React.FC = () => {
  const [tenants, setTenants] = useState<TenantGlobalOpcion[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [catalogo, setCatalogo] = useState<CatalogoHerenciaGlobal | null>(null);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const [modo, setModo] = useState<'TENANT' | 'USUARIO'>('TENANT');
  const [usuarioId, setUsuarioId] = useState('');
  const [vistasSel, setVistasSel] = useState<Set<string>>(new Set());
  const [accionesSel, setAccionesSel] = useState<Set<string>>(new Set());
  const [busqueda, setBusqueda] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const usuarioActual = useMemo(
    () => catalogo?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null,
    [catalogo, usuarioId],
  );

  const aplicarSeleccionDe = useCallback((origen: { asignacion: AsignacionUsuario | null } | null) => {
    setVistasSel(new Set(origen?.asignacion?.vistas ?? []));
    setAccionesSel(new Set(origen?.asignacion?.acciones ?? []));
  }, []);

  // Asignacion que se esta editando: el marco del tenant o la del usuario elegido.
  const asignacionActual = modo === 'TENANT' ? (catalogo?.tenantAsignacion ?? null) : (usuarioActual?.asignacion ?? null);
  const habilitado = modo === 'TENANT' || Boolean(usuarioId);

  const cargarCatalogo = useCallback(async (id: string): Promise<CatalogoHerenciaGlobal | null> => {
    if (!id) {
      setCatalogo(null);
      return null;
    }
    setLoadingCatalogo(true);
    try {
      const res = await apiFetch(`${API}/catalogo?tenantGlobal=${encodeURIComponent(id)}`, { method: 'GET', useAuth: true });
      const data = (res?.data ?? null) as CatalogoHerenciaGlobal | null;
      setCatalogo(data);
      return data;
    } catch (error) {
      setCatalogo(null);
      toast.error(mensajeError(error, 'No se pudo cargar la regla global del tenant.'));
      return null;
    } finally {
      setLoadingCatalogo(false);
    }
  }, []);

  useEffect(() => {
    const cargar = async (): Promise<void> => {
      setLoadingTenants(true);
      try {
        const res = await apiFetch(`${API}/tenants`, { method: 'GET', useAuth: true });
        const lista = Array.isArray(res?.data) ? (res.data as TenantGlobalOpcion[]) : [];
        setTenants(lista);
        if (lista.length === 1) setTenantId(lista[0].id);
      } catch (error) {
        toast.error(mensajeError(error, 'No se pudieron cargar los tenant globales.'));
      } finally {
        setLoadingTenants(false);
      }
    };
    void cargar();
  }, []);

  useEffect(() => {
    setUsuarioId('');
    aplicarSeleccionDe(null);
    void cargarCatalogo(tenantId);
  }, [tenantId, cargarCatalogo, aplicarSeleccionDe]);

  const tenantCatalogoId = catalogo?.tenantGlobal ?? '';
  useEffect(() => {
    setUsuarioId('');
    aplicarSeleccionDe(modo === 'TENANT' ? { asignacion: catalogo?.tenantAsignacion ?? null } : null);
    // Solo al cambiar de modo o al cargar otro tenant: un refresco por tiempo real no pisa la edicion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, tenantCatalogoId, aplicarSeleccionDe]);

  // Cambios hechos por otros usuarios del tenant: se refresca el catálogo sin pisar la selección en curso
  // y sin tocar las rutas autorizadas (no usa el aviso global de gobernanza).
  useEffect(() => {
    if (!tenantId) return undefined;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const alCambiar = (): void => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => { void cargarCatalogo(tenantId); }, 300);
    };
    // Cambiar una regla del tenant global (techo de vistas/acciones) también cambia el catálogo de esta pantalla.
    const alCambiarGobernanza = (evento: Event): void => {
      const scopes = (evento as CustomEvent<{ scopes?: string[] }>).detail?.scopes ?? [];
      if (scopes.includes('reglas') || scopes.includes('herencias')) alCambiar();
    };
    window.addEventListener(HERENCIA_GLOBAL_BROWSER_EVENT, alCambiar);
    window.addEventListener(GOBERNANZA_BROWSER_EVENT, alCambiarGobernanza);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener(HERENCIA_GLOBAL_BROWSER_EVENT, alCambiar);
      window.removeEventListener(GOBERNANZA_BROWSER_EVENT, alCambiarGobernanza);
    };
  }, [tenantId, cargarCatalogo]);

  const seleccionarUsuario = (usuario: UsuarioTenantGlobal): void => {
    setUsuarioId(usuario.id);
    aplicarSeleccionDe(usuario);
  };

  const alternar = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string): void => {
    setter((previo) => {
      const siguiente = new Set(previo);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  };

  const vistasVisibles = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const todas = catalogo?.vistas ?? [];
    if (!termino) return todas;
    return todas.filter((vista) => `${vista.name ?? ''} ${vista.path ?? ''}`.toLowerCase().includes(termino));
  }, [catalogo, busqueda]);

  const guardar = async (): Promise<void> => {
    if (!tenantId || !habilitado) return;
    if (!vistasSel.size || !accionesSel.size) {
      toast.error('Selecciona al menos una vista y una acción.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch(API, {
        method: 'POST',
        useAuth: true,
        body: {
          tenantGlobal: tenantId,
          alcance: modo,
          ...(modo === 'USUARIO' ? { usuarioId } : {}),
          vistas: [...vistasSel],
          acciones: [...accionesSel],
        },
      });
      toast.success(modo === 'TENANT'
        ? 'Herencia global del tenant guardada correctamente.'
        : 'Herencia global guardada correctamente.');
      const data = await cargarCatalogo(tenantId);
      aplicarSeleccionDe(modo === 'TENANT'
        ? { asignacion: data?.tenantAsignacion ?? null }
        : data?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null);
    } catch (error) {
      toast.error(mensajeError(error, 'No se pudo guardar la herencia global.'));
    } finally {
      setSaving(false);
    }
  };

  const desactivar = async (): Promise<void> => {
    const asignacion = asignacionActual;
    if (!asignacion) return;
    if (!window.confirm(modo === 'TENANT'
      ? '¿Desactivar la herencia global de todo el tenant?'
      : '¿Desactivar la herencia global de este usuario?')) return;
    setDeleting(true);
    try {
      await apiFetch(`${API}/${encodeURIComponent(asignacion.id)}`, { method: 'DELETE', useAuth: true });
      toast.success('Herencia global desactivada correctamente.');
      const data = await cargarCatalogo(tenantId);
      aplicarSeleccionDe(modo === 'TENANT'
        ? { asignacion: data?.tenantAsignacion ?? null }
        : data?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null);
    } catch (error) {
      toast.error(mensajeError(error, 'No se pudo desactivar la herencia global.'));
    } finally {
      setDeleting(false);
    }
  };

  const sinRegla = Boolean(catalogo) && catalogo?.reglaGlobal.total === 0;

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
              <div className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Cargando…</div>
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
        <div className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Cargando regla global…</div>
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
