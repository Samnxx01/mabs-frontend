import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { deleteRoute, getAllRoutes, getRouteById, type Route } from '@/app/services/routesService';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { iniciarGraciaRedireccion } from '@/app/router/redireccionRutasGuard';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de EliminarRuta. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useEliminarRuta() {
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


  // Cada recarga marca la carga durante el render (el estado ya nace cargando).
  useAjustarAlCambiar([revision], () => { setCargando(true); setError(''); });
  useEffect(() => {
    let activo = true;
    getAllRoutes().then((response) => {
      if (!activo) return;
      if (!response.success) throw new Error(response.message);
      setRutas(response.data); setPermitido(response.toolbarPolicy?.canDelete === true);
    }).catch((err) => { if (activo) setError(err.message); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision]);


  // Cada cambio de ruta reinicia la ficha durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([id, revision], () => {
    setRuta(null); setConfirmar(false);
    if (id) { setLeyendo(true); setError(''); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!id) return;
    let activo = true;
    getRouteById(id).then((response) => {
      if (!activo) return;
      if (!response.success) throw new Error(response.message);
      setRuta(response.data);
    }).catch((err) => { if (activo) setError(err.message); }).finally(() => { if (activo) setLeyendo(false); });
    return () => { activo = false; };
  }, [id, revision]);


  // Ruta elegida en este momento, para descartar respuestas en vivo de una selección anterior.
  const idRef = useRef(id);
  useEffect(() => { idRef.current = id; }, [id]);

  // Las rutas cambiaron en otra sesión: se actualizan lista y ficha sin indicadores de carga. No se
  // incrementa `revision`, que cerraría la confirmación abierta.
  useGobernanzaRealtime(async () => {
    const lista = await getAllRoutes();
    if (!lista.success) return;
    setRutas(lista.data);
    setPermitido(lista.toolbarPolicy?.canDelete === true);
    const pedido = idRef.current;
    if (!pedido) return;
    const detalle = await getRouteById(pedido);
    if (detalle.success && pedido === idRef.current) setRuta(detalle.data);
  });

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

  return {
    accion,
    autorizado,
    etiqueta,
    eliminar,
    id,
    setId,
    rutas,
    ruta,
    cargando,
    leyendo,
    guardando,
    confirmar,
    setConfirmar,
    error,
    setRevision,
  };
}
