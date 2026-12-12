import Precarga from '@/app/presentation/components/common/Precarga';
import { lazy, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePrepararAccionRuta } from './hooks/usePrepararAccionRuta';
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
  const { vista, estado, error, reintentar } = usePrepararAccionRuta(rutas, componente);

  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90dvh] w-[min(980px,calc(100vw-2rem))] overflow-y-auto sm:max-w-[980px]">
    <DialogHeader><DialogTitle>{componente === 'CrearRuta' ? 'Crear ruta' : 'Editar ruta'}</DialogTitle></DialogHeader>
    {estado === 'preparando' && <Precarga variante="seccion" mensaje="Preparando y sincronizando el editor" />}
    {estado === 'error' && <div role="alert" className="space-y-3"><p>{error}</p><Button variant="outline" onClick={reintentar}>Reintentar</Button></div>}
    {estado === 'listo' && vista && <MarcadorConsumoVista componente={componente} ruta={vista}><Suspense fallback={<Precarga variante="seccion" mensaje="Cargando formulario" />}>{componente === 'CrearRuta' ? <Creador initialTipoNodoId={tipoNodoId} onCreated={onUpdated} /> : <Editor initialRutaId={resolveRouteApiId(ruta)} onUpdated={onUpdated} />}</Suspense></MarcadorConsumoVista>}
  </DialogContent></Dialog>;
}
