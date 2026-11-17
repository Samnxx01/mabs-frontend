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

/** Acción independiente: no importa los servicios de edición ni eliminación. */
export default function CrearRuta({ initialTipoNodoId = '', onCreated }: { initialTipoNodoId?: string; onCreated?: () => void } = {}) {
  const [form, setForm] = useState(() => ({ ...vacio(), tipoNodoId: initialTipoNodoId }));
  const [rutas, setRutas] = useState<Route[]>([]);
  const [tipos, setTipos] = useState<TipoNodoRuta[]>([]);
  const [accesos, setAccesos] = useState<AccessTypeOption[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [permitido, setPermitido] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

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
      setForm(vacio()); setRevision((value) => value + 1); toast.success('Ruta creada.');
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
        <RutaDatosForm form={form} onChange={setForm} rutas={rutas} tipos={tipos} accesos={accesos} bloqueado={cargando || guardando || !permitido || Boolean(error)} />
        <div className="flex justify-end"><Button type="submit" disabled={cargando || guardando || !permitido || Boolean(error)}>{guardando ? 'Creando…' : 'Crear ruta'}</Button></div>
      </form>
    </CardContent>
  </Card></div>;
}
