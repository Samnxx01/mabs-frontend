import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { previewRoute, type Route } from '@/app/services/routesService';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { ROUTE_ROW_ACTION_IDS } from '@/app/presentation/actions/catalogs/routeRowActions';
import type { UiActionDef } from '@/app/presentation/actions';

export function useRutaRowModal(route: Route, actions: UiActionDef<Route>[]) {
  const location = useLocation();
  const [auditOpen, setAuditOpen] = useState(false);
  const previewing = useRef(false);
  const handled = useRef('');
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);
  /** Ejecuta una acción de la fila distinta de la auditoría (que solo abre su modal). */
  const ejecutarAccion = async (actionId: string) => {
    const action = actions.find((item) => item.id === actionId);
    if (!action || action.isDisabled?.(route)) return;
    if (actionId !== ROUTE_ROW_ACTION_IDS.PREVIEW) { action.onClick(route); return; }
    if (previewing.current) return;
    // La vista previa SIEMPRE se abre en una pestaña nueva y nunca reemplaza la página abierta. La pestaña se abre de
    // inmediato (dentro del clic) para que el navegador no la bloquee; la ruta autorizada se le asigna al validarla.
    const ventana = window.open('about:blank', '_blank');
    if (!ventana) {
      toast.error('El navegador bloqueó la nueva pestaña. Permite las ventanas emergentes de este sitio e inténtalo de nuevo.');
      return;
    }
    previewing.current = true;
    const current = ++revision.current;
    try {
      const response = await previewRoute(resolveRouteApiId(route));
      if (current !== revision.current) { ventana.close(); return; }
      const path = response.data?.path;
      if (!response.success || !path?.startsWith('/') || path.startsWith('//') || /[\\\s]/.test(path)) {
        throw new Error('No se pudo resolver una vista previa autorizada.');
      }
      ventana.opener = null;
      ventana.location.replace(path);
    } catch (err) {
      ventana.close();
      if (current === revision.current) {
        const mensaje = (err as Error).message;
        toast.error(mensaje);
      }
    } finally {
      if (current === revision.current) previewing.current = false;
    }
  };

  const open = async (actionId: string) => {
    if (actionId === 'ruta-auditoria') { setAuditOpen(true); return; }
    await ejecutarAccion(actionId);
  };
  // La auditoría pedida por la URL se abre durante el render, una vez por cada cambio de la consulta atendida.
  const consultaUrl = new URLSearchParams(location.search);
  const accionUrl = consultaUrl.get('accionRuta');
  const atendible = Boolean(accionUrl) && consultaUrl.get('rutaId') === resolveRouteApiId(route)
    && (accionUrl === 'ruta-auditoria' || actions.some((item) => item.id === accionUrl));
  const [urlAtendida, setUrlAtendida] = useState('');
  if (atendible && urlAtendida !== location.search) {
    setUrlAtendida(location.search);
    if (accionUrl === 'ruta-auditoria') setAuditOpen(true);
  }
  useEffect(() => {
    const search = new URLSearchParams(location.search);
    const actionId = search.get('accionRuta');
    if (!actionId || search.get('rutaId') !== resolveRouteApiId(route) || handled.current === location.search) return;
    if (actionId !== 'ruta-auditoria' && !actions.some((item) => item.id === actionId)) return;
    handled.current = location.search;
    if (actionId !== 'ruta-auditoria') void ejecutarAccion(actionId);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `ejecutarAccion` se recrea en cada render; la bandera `handled` ya evita abrir dos veces la misma acción
  }, [location.search, route, actions]);
  return { open, auditOpen, setAuditOpen };
}
