import Precarga from '@/app/presentation/components/common/Precarga';
import { prepararAccionRuta } from '@/app/services/prepararAccionRutaService';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { registeredComponentRoute } from '@/app/router/registeredComponentRoute';
import MarcadorConsumoVista from '@/app/router/MarcadorConsumoVista';
import type { Route } from '@/app/services/routesService';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';

// La página padre no hereda los endpoints de escritura de esta acción independiente.
const Editor = lazy(() => import('../EditarRuta'));
const Creador = lazy(() => import('../CrearRuta'));

export default function EditarRutaModal({ ruta, rutas, onClose, onUpdated }: {
  ruta: Route; rutas: Route[]; onClose: () => void; onUpdated: () => void;
}) {
  return <AccionRutaModal ruta={ruta} rutas={rutas} componente="EditarRuta" onClose={onClose} onUpdated={onUpdated} />;
}

export function CrearRutaModal({ rutas, tipoNodoId, onClose, onCreated }: {
  rutas: Route[]; tipoNodoId: string; onClose: () => void; onCreated: () => void;
}) {
  return <AccionRutaModal rutas={rutas} tipoNodoId={tipoNodoId} componente="CrearRuta" onClose={onClose} onUpdated={onCreated} />;
}

function AccionRutaModal({ ruta, rutas, componente, tipoNodoId, onClose, onUpdated }: {
  ruta?: Route; rutas: Route[]; componente: 'CrearRuta' | 'EditarRuta'; tipoNodoId?: string;
  onClose: () => void; onUpdated: () => void;
}) {
  const activas = rutas.filter((item) => item.estadoRuta !== false);
  const tieneFormularioCrear = activas.some((item) => item.component.replace(/\.(tsx?|jsx?)$/i, '') === 'CrearRuta');
  // Hasta registrar CrearRuta por separado, crear conserva la política privada existente.
  const vista = registeredComponentRoute(activas, componente)
    || (componente === 'CrearRuta' && !tieneFormularioCrear ? registeredComponentRoute(activas, 'GestionRutas') : undefined);
  const [estado, setEstado] = useState<'preparando' | 'listo' | 'error'>('preparando');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let activo = true;
    setEstado('preparando'); setError('');
    if (!vista) {
      setError(`No hay una ruta única parametrizada con el componente ${componente}. Regístrala con sus permisos para poder sincronizar sus APIs.`);
      setEstado('error');
      return;
    }
    const preparar = async () => {
      await prepararAccionRuta(vista, componente);
      if (activo) setEstado('listo');
    };
    void preparar().catch((err) => { if (activo) { setError((err as Error).message); setEstado('error'); } });
    return () => { activo = false; };
  }, [vista, componente, revision]);

  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90dvh] w-[min(980px,calc(100vw-2rem))] overflow-y-auto sm:max-w-[980px]">
    <DialogHeader><DialogTitle>{componente === 'CrearRuta' ? 'Crear ruta' : 'Editar ruta'}</DialogTitle></DialogHeader>
    {estado === 'preparando' && <Precarga variante="seccion" mensaje="Preparando y sincronizando el editor" />}
    {estado === 'error' && <div role="alert" className="space-y-3"><p>{error}</p><Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></div>}
    {estado === 'listo' && vista && <MarcadorConsumoVista componente={componente} ruta={vista}><Suspense fallback={<Precarga variante="seccion" mensaje="Cargando formulario" />}>{componente === 'CrearRuta' ? <Creador initialTipoNodoId={tipoNodoId} onCreated={onUpdated} /> : <Editor initialRutaId={resolveRouteApiId(ruta)} onUpdated={onUpdated} />}</Suspense></MarcadorConsumoVista>}
  </DialogContent></Dialog>;
}
