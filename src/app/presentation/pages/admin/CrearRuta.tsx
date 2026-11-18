import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createRoute, getAllRoutes, getAccessTypes, getTiposNodoRuta, type Route, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import { invalidateSidebarCache } from '@/app/services/routeService';
import RutaDatosForm from './editar-ruta/components/RutaDatosForm';
import { validarRutaForm, type RutaForm } from './editar-ruta/editarRutaForm';

const vacio = (): RutaForm => ({ name: '', path: '', component: '', icon: '', order: 0, tipoNodoId: '', padreId: '', heredaDeRuta: '', accessType: [], estadoRuta: true, mostrarEnNavbarPublico: false, mostrarEnSidebar: false, mostrarEnMenuUsuario: false });

interface Borrador { form: RutaForm; pathManual: boolean }

// Borrador por tipo de nodo: al cerrar el modal (X, Esc o clic fuera) lo escrito se conserva hasta crear la ruta.
// Vive en memoria y en sessionStorage, así que también sobrevive a recargar la página en la misma pestaña.
const borradores = new Map<string, Borrador>();
const claveBorrador = (tipoNodoId: string): string => `crear-ruta-borrador:${tipoNodoId || 'sin-tipo'}`;

const leerBorrador = (tipoNodoId: string): Borrador | null => {
  const clave = claveBorrador(tipoNodoId);
  const enMemoria = borradores.get(clave);
  if (enMemoria) return enMemoria;
  try {
    const crudo = window.sessionStorage.getItem(clave);
    const parseado = crudo ? JSON.parse(crudo) as Borrador : null;
    if (parseado?.form && typeof parseado.form === 'object') { borradores.set(clave, parseado); return parseado; }
  } catch { /* sin sessionStorage: solo memoria */ }
  return null;
};

const guardarBorrador = (tipoNodoId: string, borrador: Borrador | null): void => {
  const clave = claveBorrador(tipoNodoId);
  if (borrador) borradores.set(clave, borrador); else borradores.delete(clave);
  try {
    if (borrador) window.sessionStorage.setItem(clave, JSON.stringify(borrador)); else window.sessionStorage.removeItem(clave);
  } catch { /* cuota o modo privado: el borrador queda en memoria */ }
};

const formularioSinCambios = (form: RutaForm): boolean =>
  !form.name && !form.path && !form.component && !form.icon && !form.padreId && form.accessType.length === 0 && form.order === 0;

/** Acción independiente: no importa los servicios de edición ni eliminación. */
export default function CrearRuta({ initialTipoNodoId = '', onCreated }: { initialTipoNodoId?: string; onCreated?: () => void } = {}) {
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

  useEffect(() => {
    let activo = true;
    setCargando(true); setError('');
    Promise.all([getAllRoutes(), getTiposNodoRuta(), getAccessTypes()]).then(([lista, tiposResp, accesosResp]) => {
      if (!activo) return;
      if (!lista.success || !tiposResp.success || !accesosResp.success) throw new Error('No se pudieron cargar los catálogos.');
      setRutas(lista.data); setTipos(tiposResp.data); setAccesos(accesosResp.data);
      setPermitido(lista.toolbarPolicy?.canCreate === true);
    }).catch((err) => { if (activo) setError(err.message); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision]);

  const crear = async () => {
    if (cargando || guardando || !permitido || error) return;
    const mensaje = validarRutaForm(form, '', rutas, tipos, accesos);
    if (mensaje) { toast.error(mensaje); return; }
    const tipo = tipos.find((item) => normalizeMongoId(item) === form.tipoNodoId)!;
    const seleccionados = accesos.filter((item) => form.accessType.includes(normalizeMongoId(item)));
    const layouts = seleccionados.map((item) => item.layout).filter(Boolean);
    setGuardando(true);
    try {
      const response = await createRoute({
        name: form.name.trim(), path: form.path.trim(), component: form.component.trim(), icon: form.icon.trim() || undefined,
        layout: layouts.join(', '), tipoNodo: tipo.codigo, tipoNodoId: form.tipoNodoId,
        padreId: form.padreId || null, heredaDeRuta: form.heredaDeRuta || null,
        accessType: form.accessType, isActive: form.estadoRuta,
        mostrarEnNavbarPublico: form.mostrarEnNavbarPublico && seleccionados.some((item) => item.accessType === 'PUBLIC'),
        mostrarEnSidebar: form.mostrarEnSidebar && seleccionados.some((item) => item.accessType === 'PRIVATE'),
        mostrarEnMenuUsuario: form.mostrarEnMenuUsuario, order: form.order,
      });
      if (!response.success) throw new Error(response.message || 'No se pudo crear la ruta.');
      invalidateSidebarCache(); window.dispatchEvent(new CustomEvent('admin-routes-updated'));
      setPathManual(false); setForm({ ...vacio(), tipoNodoId: initialTipoNodoId }); setRevision((value) => value + 1); toast.success('Ruta creada.');
      onCreated?.();
    } catch (err) { toast.error((err as Error).message); }
    finally { setGuardando(false); }
  };

  return <div className="mx-auto max-w-5xl p-4 sm:p-6"><Card>
    <CardHeader><CardTitle>Crear ruta</CardTitle></CardHeader>
    <CardContent className="space-y-5">
      {cargando && <p role="status">Cargando catálogos…</p>}
      {error && <div role="alert">{error} <Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></div>}
      {!cargando && !error && !permitido && <p role="alert">Tu rol no tiene permiso para crear rutas.</p>}
      <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); void crear(); }}>
        <RutaDatosForm form={form} onChange={setForm} rutas={rutas} tipos={tipos} accesos={accesos} pathAutomatico pathManual={pathManual} onPathManualChange={setPathManual} ocultarHerencia bloqueado={cargando || guardando || !permitido || Boolean(error)} />
        <div className="flex justify-end"><Button type="submit" disabled={cargando || guardando || !permitido || Boolean(error)}>{guardando ? 'Creando…' : 'Crear ruta'}</Button></div>
      </form>
    </CardContent>
  </Card></div>;
}
