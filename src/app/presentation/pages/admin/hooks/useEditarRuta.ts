import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getAllRoutes, getRouteById, getAccessTypes, getTiposNodoRuta, updateRoute, type Route, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId, resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { iniciarGraciaRedireccion } from '@/app/router/redireccionRutasGuard';
import { getComponentLabel } from '@/app/router/componentRegistry';
import { cambiosRuta, rutaAFormulario, validarRutaForm, type RutaForm } from '../editar-ruta/editarRutaForm';
import { EditarRutaProps } from './editarRutaTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de EditarRuta. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useEditarRuta(props: EditarRutaProps) {
  const { initialRutaId, onUpdated } = props;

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


  // Cada recarga de catálogos marca la carga durante el render (el estado ya nace cargando).
  useAjustarAlCambiar([revision], () => { setCargando(true); setError(''); });
  useEffect(() => {
    let activo = true;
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


  // Cada lectura de ruta reinicia el formulario durante el render (sin cascada desde el efecto).
  // `error` solo se lee como guarda, igual que en el efecto.
  useAjustarAlCambiar([rutaId, cargando, tipos, revision], () => {
    if (!rutaId || cargando || error) return;
    setLeyendo(true); setRuta(null); setForm(null); setOriginal(null);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!rutaId || cargando || error) return;
    let activo = true;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `error` solo se lee como guarda; incluirlo cancelaría (activo=false) la lectura en curso al fallar y dejaría `leyendo` activo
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

  return {
    modificado,
    seleccionadaListado,
    editable,
    bloqueado,
    tipo,
    opcionesRutas,
    elegir,
    revisar,
    guardar,
    rutas,
    tipos,
    accesos,
    rutaId,
    setRutaId,
    ruta,
    form,
    setForm,
    original,
    busqueda,
    setBusqueda,
    cargando,
    leyendo,
    guardando,
    error,
    setError,
    setRevision,
    pendiente,
    setPendiente,
    confirmarGuardado,
    setConfirmarGuardado,
  };
}
