import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { deleteRoute, getAllRoutes, getRouteById, type Route } from '@/app/services/routesService';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { iniciarGraciaRedireccion } from '@/app/router/redireccionRutasGuard';

/** El backend determina por rol si corresponde eliminar o desactivar. */
export default function EliminarRuta() {
  const params = useParams<{ id?: string }>();
  const [search] = useSearchParams();
  const [id, setId] = useState(() => params.id || search.get('rutaId') || '');
  const [rutas, setRutas] = useState<Route[]>([]);
  const [ruta, setRuta] = useState<Route | null>(null);
  const [permitido, setPermitido] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [leyendo, setLeyendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let activo = true; setCargando(true); setError('');
    getAllRoutes().then((response) => {
      if (!activo) return;
      if (!response.success) throw new Error(response.message);
      setRutas(response.data); setPermitido(response.toolbarPolicy?.canDelete === true);
    }).catch((err) => { if (activo) setError(err.message); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision]);

  useEffect(() => {
    setRuta(null); setConfirmar(false);
    if (!id) return;
    let activo = true; setLeyendo(true); setError('');
    getRouteById(id).then((response) => {
      if (!activo) return;
      if (!response.success) throw new Error(response.message);
      setRuta(response.data);
    }).catch((err) => { if (activo) setError(err.message); }).finally(() => { if (activo) setLeyendo(false); });
    return () => { activo = false; };
  }, [id, revision]);

  const listado = rutas.find((item) => resolveRouteApiId(item) === id);
  const accion = listado?.accionBajaPermitida;
  const autorizado = permitido && listado?.puedeGestionarBaja === true && ruta?.puedeGestionarBaja !== false
    && (accion === 'ELIMINAR' || accion === 'DESACTIVAR') && (!ruta?.accionBajaPermitida || ruta.accionBajaPermitida === accion);
  const etiqueta = accion === 'DESACTIVAR' ? 'Desactivar' : 'Eliminar';
  const eliminar = async () => {
    if (!ruta || !autorizado || guardando || cargando || leyendo || error) return;
    setGuardando(true);
    try {
      const response = await deleteRoute(resolveRouteApiId(ruta), { accion: accion as 'ELIMINAR' | 'DESACTIVAR' });
      if (!response.success) throw new Error(response.message);
      setConfirmar(false); setId(''); setRuta(null); setRevision((value) => value + 1);
      iniciarGraciaRedireccion(); invalidateSidebarCache(); window.dispatchEvent(new CustomEvent('admin-routes-updated'));
      toast.success(response.message || 'Acción completada.');
    } catch (err) { toast.error((err as Error).message); }
    finally { setGuardando(false); }
  };

  return <div className="mx-auto max-w-3xl p-4 sm:p-6"><Card>
    <CardHeader><CardTitle>Eliminar o desactivar ruta</CardTitle></CardHeader>
    <CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">La acción disponible depende de los permisos de tu rol sobre la ruta seleccionada.</p>
      <Select value={id} onValueChange={setId} disabled={cargando || guardando}><SelectTrigger aria-label="Ruta a eliminar"><SelectValue placeholder="Selecciona una ruta" /></SelectTrigger><SelectContent>{rutas.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name} · {item.path}</SelectItem>)}</SelectContent></Select>
      {(cargando || leyendo) && <p role="status">Consultando permisos…</p>}
      {error && <div role="alert">{error} <Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></div>}
      {ruta && !leyendo && <div className="space-y-4 rounded-xl border p-4"><p className="font-medium">{ruta.name}</p><p className="break-all text-sm">{ruta.path}</p>
        {!autorizado && !cargando && <p role="alert">Tu rol no tiene una acción de baja permitida para esta ruta.</p>}
        <Button variant="destructive" disabled={!autorizado || guardando || cargando || Boolean(error)} onClick={() => setConfirmar(true)}>{etiqueta} ruta</Button>
      </div>}
    </CardContent>
  </Card><AlertDialog open={confirmar} onOpenChange={(value) => { if (!guardando) setConfirmar(value); }}><AlertDialogContent>
    <AlertDialogHeader><AlertDialogTitle>{etiqueta} {ruta?.name}</AlertDialogTitle><AlertDialogDescription>{accion === 'DESACTIVAR' ? 'La ruta dejará de estar activa.' : 'Se solicitará la eliminación de esta ruta. El servidor comprobará los permisos y las dependencias antes de realizarla.'}</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter><AlertDialogCancel disabled={guardando}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={guardando || !autorizado} onClick={(event) => { event.preventDefault(); void eliminar(); }}>{guardando ? 'Procesando…' : `Confirmar ${etiqueta.toLowerCase()}`}</AlertDialogAction></AlertDialogFooter>
  </AlertDialogContent></AlertDialog></div>;
}
