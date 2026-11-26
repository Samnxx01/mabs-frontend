import Precarga from '@/app/presentation/components/common/Precarga';
import { useLocation } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AuditoriaCrudModal from '@/app/presentation/components/auditoria/AuditoriaCrudModal';
import { useRutaRowModal } from '../../hooks/useRutaRowModal';
import { History } from 'lucide-react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { useParameterizedActions, type UiActionDef } from '@/app/presentation/actions';
import { ROUTE_ROW_ACTION_IDS } from '@/app/presentation/actions/catalogs/routeRowActions';
import type { Route } from '@/app/services/routesService';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { resolveRouteActionLink } from '@/app/services/routeActionLinks';

export function GestionRutasRowLinks({ route, routes, catalog, allowedIds }: {
  route: Route; routes: Route[]; catalog: UiActionDef<Route>[]; allowedIds: string[];
}) {
  const actions = useParameterizedActions({ catalog, allowedIds, context: route });
  const id = resolveRouteApiId(route);
  const location = useLocation();
  const modal = useRutaRowModal(route, actions);
  const fallback = (actionId: string) => {
    const query = new URLSearchParams(location.search);
    query.set('rutaId', id); query.set('accionRuta', actionId);
    return location.pathname + '?' + query.toString();
  };
  const click = (event: React.MouseEvent, actionId: string) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault(); void modal.open(actionId);
  };
  const audit = resolveRouteActionLink(routes, 'AuditoriaRuta', id) || fallback('ruta-auditoria');
  return <>
    <GovernedButton actionId="ruta-auditoria" variant="ghost" size="icon" className="h-8 w-8"
      href={audit} disabled={!id} onClick={(event) => click(event, 'ruta-auditoria')} aria-label="Ver auditoría"
      title={audit ? 'Ver auditoría' : 'Registra una ruta activa con el componente AuditoriaRuta'}>
      <History className="h-4 w-4" />
    </GovernedButton>
    {actions.map((action) => {
      const component = action.id === ROUTE_ROW_ACTION_IDS.EDITAR ? 'EditarRuta'
        : action.id === ROUTE_ROW_ACTION_IDS.BAJA ? 'EliminarRuta' : 'VistaPreviaRuta';
      const href = resolveRouteActionLink(routes, component, id) || fallback(action.id);
      const Icon = action.icon;
      const title = typeof action.title === 'function' ? action.title(route) : action.title || action.label;
      return <GovernedButton key={action.id} actionId={action.id} variant={action.variant ?? 'ghost'}
        size="icon" className="h-8 w-8" href={href} onClick={(event) => click(event, action.id)}
        disabled={!id || action.isDisabled?.(route)} aria-label={action.label}
        title={href ? title : `Registra una ruta activa con el componente ${component}`}>
        <Icon className="h-4 w-4" />
      </GovernedButton>;
    })}
    <AuditoriaCrudModal open={modal.auditOpen} onOpenChange={modal.setAuditOpen} entidad="RUTA_SEGURIDAD" entidadId={id} titulo={route.name} />
    <Dialog open={modal.previewOpen} onOpenChange={modal.setPreviewOpen}>
      <DialogContent className="max-w-[95vw] h-[90dvh] flex flex-col">
        <DialogHeader><DialogTitle>{route.name}</DialogTitle></DialogHeader>
        {modal.previewPath ? <iframe title={route.name} src={modal.previewPath} className="w-full flex-1 border-0" />
          : modal.error ? <p role="alert">{modal.error}</p> : <Precarga variante="seccion" mensaje="Cargando vista previa" />}
      </DialogContent>
    </Dialog>
  </>;
}
