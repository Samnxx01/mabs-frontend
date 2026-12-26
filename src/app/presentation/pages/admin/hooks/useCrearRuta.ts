import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { createRoute, getAllRoutes, getAccessTypes, getTiposNodoRuta, type Route, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { validarRutaForm, type RutaForm } from '../editar-ruta/editarRutaForm';
import { vacio, leerBorrador, guardarBorrador, formularioSinCambios, CrearRutaProps } from './crearRutaTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import { conAccesoDeContenedor } from '@/app/utils/accesoContenedorRuta';

/**
 * Estado, efectos y acciones de CrearRuta. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useCrearRuta(props: CrearRutaProps) {
  const { initialTipoNodoId = '', onCreated } = props;

  const [form, setForm] = useState<RutaForm>(() => leerBorrador(initialTipoNodoId)?.form ?? { ...vacio(), tipoNodoId: initialTipoNodoId });

  const [pathManual, setPathManual] = useState<boolean>(() => leerBorrador(initialTipoNodoId)?.pathManual ?? false);

  const [rutas, setRutas] = useState<Route[]>([]);

  const [tipos, setTipos] = useState<TipoNodoRuta[]>([]);

  const [accesos, setAccesos] = useState<AccessTypeOption[]>([]);

  const [cargando, setCargando] = useState(true);

  const [guardando, setGuardando] = useState(false);

  const [permitido, setPermitido] = useState(false);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);


  // Cada cambio actualiza el borrador; un formulario vacío (recién creado o sin tocar) no deja borrador.
  useEffect(() => {
    guardarBorrador(initialTipoNodoId, formularioSinCambios(form) ? null : { form, pathManual });
  }, [form, pathManual, initialTipoNodoId]);


  // Cada recarga marca la carga durante el render (el estado ya nace cargando).
  useAjustarAlCambiar([revision], () => { setCargando(true); setError(''); });
  useEffect(() => {
    let activo = true;
    Promise.all([getAllRoutes(), getTiposNodoRuta(), getAccessTypes()]).then(([lista, tiposResp, accesosResp]) => {
      if (!activo) return;
      if (!lista.success || !tiposResp.success || !accesosResp.success) throw new Error('No se pudieron cargar los catálogos.');
      setRutas(lista.data); setTipos(tiposResp.data); setAccesos(accesosResp.data);
      setPermitido(lista.toolbarPolicy?.canCreate === true);
    }).catch((err) => { if (activo) setError(err.message); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision]);


  // Suite y módulo se muestran (y envían) con el acceso privado ya marcado.
  const formEfectivo = conAccesoDeContenedor(form, tipos, accesos);

  const crear = async () => {
    if (cargando || guardando || !permitido || error) return;
    const mensaje = validarRutaForm(formEfectivo, '', rutas, tipos, accesos);
    if (mensaje) { toast.error(mensaje); return; }
    const tipo = tipos.find((item) => normalizeMongoId(item) === formEfectivo.tipoNodoId)!;
    const seleccionados = accesos.filter((item) => formEfectivo.accessType.includes(normalizeMongoId(item)));
    const layouts = seleccionados.map((item) => item.layout).filter(Boolean);
    setGuardando(true);
    try {
      const response = await createRoute({
        name: formEfectivo.name.trim(), path: formEfectivo.path.trim(), component: formEfectivo.component.trim(), icon: formEfectivo.icon.trim() || undefined,
        layout: layouts.join(', '), tipoNodo: tipo.codigo, tipoNodoId: formEfectivo.tipoNodoId,
        padreId: formEfectivo.padreId || null, heredaDeRuta: formEfectivo.heredaDeRuta || null,
        accessType: formEfectivo.accessType, isActive: formEfectivo.estadoRuta,
        mostrarEnNavbarPublico: formEfectivo.mostrarEnNavbarPublico && seleccionados.some((item) => item.accessType === 'PUBLIC'),
        mostrarEnSidebar: formEfectivo.mostrarEnSidebar && seleccionados.some((item) => item.accessType === 'PRIVATE'),
        mostrarEnMenuUsuario: formEfectivo.mostrarEnMenuUsuario, order: formEfectivo.order,
      });
      if (!response.success) throw new Error(response.message || 'No se pudo crear la ruta.');
      invalidateSidebarCache(); window.dispatchEvent(new CustomEvent('admin-routes-updated'));
      setPathManual(false); setForm({ ...vacio(), tipoNodoId: initialTipoNodoId }); setRevision((value) => value + 1); toast.success('Ruta creada.');
      onCreated?.();
    } catch (err) { toast.error((err as Error).message); }
    finally { setGuardando(false); }
  };

  return {
    crear,
    form: formEfectivo,
    setForm,
    pathManual,
    setPathManual,
    rutas,
    tipos,
    accesos,
    cargando,
    guardando,
    permitido,
    error,
    setRevision,
  };
}
