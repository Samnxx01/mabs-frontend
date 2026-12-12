import { resolveRouteId } from '../gestionRutasResolvers';
import { toast } from 'react-toastify';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { iniciarGraciaRedireccion } from '@/app/router/redireccionRutasGuard';
import { updateRoute, deleteRoute, toggleRouteStatus, type Route, type CreateRouteDto } from '@/app/services/routesService';
import { swalFire } from '@/lib/sweetalert';

type Opciones = {
  routesActorTipo: string;
  loadRoutes: () => Promise<void>;
  resolveAccessTypeIds: (route: Route) => string[];
  getAccessTypeCodesByIds: (ids?: string[]) => string[];
  resolveHybridAccessTypeIdsForRoute: (route: Route, requiredCode: 'PUBLIC' | 'PRIVATE') => string[];
};

/** Baja, activación y visibilidad (navbar y sidebar) de una ruta. */
export function useAccionesRuta({
  routesActorTipo, loadRoutes, resolveAccessTypeIds, getAccessTypeCodesByIds, resolveHybridAccessTypeIdsForRoute,
}: Opciones) {
  const notifyRoutesUpdated = (): void => {
    // Crear/editar rutas hace que el servidor recalcule las rutas autorizadas: sin esta gracia el router
    // expulsaba al usuario al inicio si su pantalla actual aún no figuraba en la lista.
    iniciarGraciaRedireccion();
    invalidateSidebarCache();
    window.dispatchEvent(new CustomEvent('admin-routes-updated'));
  };

  const handleDeleteRoute = async (route: Route): Promise<void> => {
    const actorTipo = String(routesActorTipo || '').trim().toUpperCase();
    const esSuperAdminActor = actorTipo === 'SUPERADMIN'
      || actorTipo === 'DIOS'
      || actorTipo === 'DESARROLLADOR';
    let accionSeleccionada: 'ELIMINAR' | 'DESACTIVAR' | null = null;

    if (esSuperAdminActor) {
      const result = await swalFire({
        title: 'Gestionar baja de ruta',
        text: `Selecciona si deseas desactivar o eliminar la ruta "${route.name}".`,
        icon: 'warning',
        showCancelButton: true,
        showDenyButton: true,
        confirmButtonText: 'Eliminar',
        denyButtonText: 'Desactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc2626',
        denyButtonColor: '#2563eb',
      });

      if (result.isConfirmed) accionSeleccionada = 'ELIMINAR';
      if (result.isDenied) accionSeleccionada = 'DESACTIVAR';
      if (!accionSeleccionada) return;
    } else if (actorTipo === 'GLOBAL') {
      const result = await swalFire({
        title: 'Desactivar ruta',
        text: `La ruta "${route.name}" sera desactivada.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Desactivar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#2563eb',
      });

      if (!result.isConfirmed) return;
      accionSeleccionada = 'DESACTIVAR';
    } else {
      return;
    }

    try {
      const response = await deleteRoute(resolveRouteId(route), { accion: accionSeleccionada });
      toast.success(response?.message || 'Action completed successfully');
      notifyRoutesUpdated();
      await loadRoutes();
    } catch (error: unknown) {
      console.error('Error deleting route:', error);
      const fallbackMessage = accionSeleccionada === 'ELIMINAR' ? 'Error deleting route' : 'Error deactivating route';
      toast.error((error as Error)?.message || fallbackMessage);
    }
  };

  const handleToggleStatus = async (route: Route): Promise<void> => {
    try {
      await toggleRouteStatus(resolveRouteId(route), !route.estadoRuta);
      toast.success(`Route ${!route.estadoRuta ? 'enabled' : 'disabled'}`);
      notifyRoutesUpdated();
      await loadRoutes();
    } catch (error: unknown) {
      console.error('Error toggling route:', error);
      toast.error((error as Error)?.message || 'Error changing route status');
    }
  };

  const handleTogglePublicStatus = async (route: Route): Promise<void> => {
    const next = route?.mostrarEnNavbarPublico !== true;
    const accessType = next
      ? resolveHybridAccessTypeIdsForRoute(route, 'PUBLIC')
      : resolveAccessTypeIds(route);
    if (next && !getAccessTypeCodesByIds(accessType).includes('PUBLIC')) {
      toast.error('No hay access PUBLIC activo para dejar la ruta híbrida.');
      return;
    }

    try {
      await updateRoute(resolveRouteId(route), {
        accessType,
        mostrarEnNavbarPublico: next,
        mostrarEnSidebar: route.mostrarEnSidebar === true,
      } as CreateRouteDto);
      toast.success(next ? 'Navbar publico activado' : 'Navbar publico desactivado');
      notifyRoutesUpdated();
      await loadRoutes();
    } catch (error: unknown) {
      console.error('Error toggling public route status:', error);
      toast.error((error as Error)?.message || 'Error al cambiar estado publico');
    }
  };

  const handleTogglePrivateStatus = async (route: Route): Promise<void> => {
    const next = route?.mostrarEnSidebar !== true;
    const accessType = next
      ? resolveHybridAccessTypeIdsForRoute(route, 'PRIVATE')
      : resolveAccessTypeIds(route);
    if (next && !getAccessTypeCodesByIds(accessType).includes('PRIVATE')) {
      toast.error('No hay access PRIVATE activo para dejar la ruta híbrida.');
      return;
    }

    try {
      await updateRoute(resolveRouteId(route), {
        accessType,
        mostrarEnSidebar: next,
        mostrarEnNavbarPublico: route.mostrarEnNavbarPublico === true,
      } as CreateRouteDto);
      toast.success(next ? 'Sidebar privado activado' : 'Sidebar privado desactivado');
      notifyRoutesUpdated();
      await loadRoutes();
    } catch (error: unknown) {
      console.error('Error toggling private route status:', error);
      toast.error((error as Error)?.message || 'Error al cambiar estado privado');
    }
  };

  return {
    notifyRoutesUpdated,
    handleDeleteRoute,
    handleToggleStatus,
    handleTogglePublicStatus,
    handleTogglePrivateStatus,
  };
}
