import RutaDatosForm from './editar-ruta/components/RutaDatosForm';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Loader2, Pencil, RefreshCw, Save, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { getAllRoutes, getRouteById, getAccessTypes, getTiposNodoRuta, updateRoute, type Route, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId, resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { iniciarGraciaRedireccion } from '@/app/router/redireccionRutasGuard';
import { getComponentLabel } from '@/app/router/componentRegistry';
import { cambiosRuta, rutaAFormulario, validarRutaForm, type RutaForm } from './editar-ruta/editarRutaForm';

/** Página independiente de edición. Se registra en Gestión de Rutas como EditarRuta. */
export default function EditarRuta({ initialRutaId, onUpdated }: { initialRutaId?: string; onUpdated?: () => void } = {}) {
  const params = useParams<{ id?: string }>();
  const [search] = useSearchParams();
  const [rutas, setRutas] = useState<Route[]>([]);
  const [tipos, setTipos] = useState<TipoNodoRuta[]>([]);
  const [accesos, setAccesos] = useState<AccessTypeOption[]>([]);
  const [puedeEditarListado, setPuedeEditarListado] = useState(true);
  const [rutaId, setRutaId] = useState(() => initialRutaId || params.id || search.get('rutaId') || '');
  const [ruta, setRuta] = useState<Route | null>(null);
  const [form, setForm] = useState<RutaForm | null>(null);
  const [original, setOriginal] = useState<RutaForm | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [confirmarGuardado, setConfirmarGuardado] = useState(false);

  useEffect(() => {
    let activo = true;
    setCargando(true); setError('');
    Promise.all([getAllRoutes(), getTiposNodoRuta(), getAccessTypes()])
      .then(([lista, catalogoTipos, catalogoAccesos]) => {
        if (!activo) return;
        if (!lista.success || !catalogoTipos.success || !catalogoAccesos.success) throw new Error('No se pudieron cargar los catálogos del editor.');
        setRutas(lista.data); setTipos(catalogoTipos.data); setAccesos(catalogoAccesos.data);
        setPuedeEditarListado(lista.toolbarPolicy?.canEdit !== false);
      })
      .catch((err) => { if (activo) setError(err.message || 'No se pudo cargar el editor.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision]);

  useEffect(() => {
    if (!rutaId || cargando || error) return;
    let activo = true;
    setLeyendo(true); setRuta(null); setForm(null); setOriginal(null);
    getRouteById(rutaId).then((response) => {
      if (!activo) return;
      if (!response.success || !response.data) throw new Error(response.message || 'Ruta no disponible.');
      if (!response.data.name || !response.data.path) console.warn('[EditarRuta] Detalle incompleto', { rutaId, claves: Object.keys(response.data), respuesta: response });
      if (!response.data.name || !response.data.path) throw new Error('El detalle de la ruta llegó incompleto. Recarga el backend antes de editar.');
      const actual = rutaAFormulario(response.data, tipos);
      setRuta(response.data); setForm(actual); setOriginal(actual);
    }).catch((err) => { if (activo) setError(err.message || 'No se pudo cargar la ruta.'); })
      .finally(() => { if (activo) setLeyendo(false); });
    return () => { activo = false; };
  }, [rutaId, cargando, tipos, revision]);

  const patch = form && original ? cambiosRuta(form, original) : {};
  const modificado = Object.keys(patch).length > 0;
  const seleccionadaListado = rutas.find((item) => resolveRouteApiId(item) === rutaId);
  const editable = puedeEditarListado && ruta?.puedeEditar !== false && seleccionadaListado?.puedeEditar !== false;
  const bloqueado = guardando || leyendo || Boolean(error) || !editable;
  const tipo = tipos.find((item) => normalizeMongoId(item) === form?.tipoNodoId);
  const seleccionAccesos = accesos.filter((item) => form?.accessType.includes(normalizeMongoId(item)));
  const publico = seleccionAccesos.some((item) => item.accessType === 'PUBLIC');
  const privado = seleccionAccesos.some((item) => item.accessType === 'PRIVATE');
  const opcionesRutas = rutas.filter((item) => resolveRouteApiId(item) === rutaId || `${item.name} ${item.path} ${getComponentLabel(item.component)}`.toLowerCase().includes(busqueda.trim().toLowerCase()));


  const elegir = (id: string) => {
    if (id === rutaId || guardando) return;
    if (modificado) setPendiente(id);
    else { setError(''); setRutaId(id); }
  };

  const revisar = () => {
    if (!form || !ruta || bloqueado || !modificado) return;
    const mensaje = validarRutaForm(form, rutaId, rutas, tipos, accesos);
    if (mensaje) { toast.error(mensaje); return; }
    setConfirmarGuardado(true);
  };

  const guardar = async () => {
    if (!ruta || !form || !original || guardando || !editable) return;
    const mensaje = validarRutaForm(form, rutaId, rutas, tipos, accesos);
    if (mensaje) { toast.error(mensaje); return; }
    const cambios = cambiosRuta(form, original);
    if (cambios.tipoNodoId && tipo) cambios.tipoNodo = tipo.codigo;
    if (cambios.accessType) {
      if (!publico) cambios.mostrarEnNavbarPublico = false;
      if (!privado) cambios.mostrarEnSidebar = false;
    }
    setGuardando(true);
    try {
      const response = await updateRoute(resolveRouteApiId(ruta), cambios);
      if (!response.success) throw new Error(response.message || 'No se pudo actualizar la ruta.');
      if (cambios.estadoRuta !== undefined && response.data?.estadoRuta !== cambios.estadoRuta) {
        throw new Error('El servidor no confirmó el cambio de estado. Recarga la ruta y verifica que el backend esté actualizado.');
      }
      setConfirmarGuardado(false);
      // Se conserva la selección; se vuelve a leer el estado definitivo y sus permisos.
      setOriginal({ ...form });
      iniciarGraciaRedireccion(); invalidateSidebarCache();
      window.dispatchEvent(new CustomEvent('admin-routes-updated'));
      setRevision((value) => value + 1);
      toast.success('Ruta actualizada.');
      onUpdated?.();
    } catch (err) { toast.error((err as Error).message || 'No se pudo actualizar la ruta.'); }
    finally { setGuardando(false); }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Pencil className="h-5 w-5 text-primary" /> Editar ruta</CardTitle>
          <CardDescription>Selecciona una ruta para editar su jerarquía, componente y presentación.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Buscar ruta" className="pl-9" placeholder="Buscar por nombre, ruta o componente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></div>
            <Button type="button" variant="outline" size="icon" aria-label="Recargar editor" disabled={cargando || guardando || modificado} onClick={() => setRevision((value) => value + 1)}><RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} /></Button>
          </div>
          <Select value={rutaId} onValueChange={elegir} disabled={cargando || guardando}>
            <SelectTrigger aria-label="Ruta a editar"><SelectValue placeholder="Selecciona una ruta existente" /></SelectTrigger>
            <SelectContent>{opcionesRutas.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name} · {item.path}</SelectItem>)}</SelectContent>
          </Select>
          {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}
          {(cargando || leyendo) && <p role="status" className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando editor…</p>}
        </CardContent>
      </Card>

      {ruta && form && !leyendo && !cargando && <Card>
        <CardHeader><CardTitle className="text-lg">{ruta.name}</CardTitle><CardDescription>{ruta.path}</CardDescription></CardHeader>
        <CardContent>
          {!editable && <p className="mb-5 flex items-center gap-2 rounded-lg bg-muted p-3 text-sm"><ShieldCheck className="h-4 w-4" /> Tu acceso a esta ruta es de consulta.</p>}
          <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); revisar(); }}>
            <RutaDatosForm form={form} onChange={setForm} rutas={rutas} tipos={tipos} accesos={accesos} rutaId={rutaId} bloqueado={bloqueado} puedeCambiarEstado={ruta.puedeCambiarEstado !== false && seleccionadaListado?.puedeCambiarEstado !== false} />
            <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={guardando || !modificado} onClick={() => setPendiente(rutaId)}>Descartar cambios</Button><Button type="submit" disabled={bloqueado || !modificado}><Save className="mr-2 h-4 w-4" /> Actualizar ruta</Button></div>
          </form>
        </CardContent>
      </Card>}

      <AlertDialog open={pendiente !== null} onOpenChange={(value) => { if (!value) setPendiente(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>¿Descartar los cambios?</AlertDialogTitle><AlertDialogDescription>Los cambios que aún no guardaste se perderán.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Seguir editando</AlertDialogCancel><AlertDialogAction onClick={() => { setForm(original); setError(''); if (pendiente) setRutaId(pendiente); setPendiente(null); }}>Descartar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      <AlertDialog open={confirmarGuardado} onOpenChange={(value) => { if (!guardando) setConfirmarGuardado(value); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Actualizar {ruta?.name}</AlertDialogTitle><AlertDialogDescription>Se guardarán los cambios de esta ruta. Modificar el componente, la jerarquía o el tipo de acceso puede cambiar cómo se muestra y quién puede acceder.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={guardando}>Volver</AlertDialogCancel><AlertDialogAction disabled={guardando} onClick={(e) => { e.preventDefault(); void guardar(); }}>{guardando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirmar actualización</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}
