import type { RouteMenuTag } from './rutasApiTipos';

export function rutasMenuSesion(tags: RouteMenuTag[], normalizar: (component: string, path: string) => string) {
  return tags.flatMap(tag => {
    if (tag.estado === false || tag.canView === false || tag.ruta?.estadoRuta === false) return [];
    const raw = (tag.routePath || tag.ruta?.path || '').trim();
    if (!raw) return [];
    const path = '/admin/' + raw.replace(/^\/?admin\//i, '').replace(/^\//, '');
    const configurado = tag.ruta?.component?.trim();
    // El menú resuelto puede incluir el destino del Dashboard sin el nombre del componente.
    const dashboard = path.replace(/\/$/, '').toLowerCase() === '/admin/parametros/dashboard-admin';
    const component = normalizar(configurado || (dashboard ? 'Dashboard' : ''), path);
    return component ? [{ path, component }] : [];
  });
}