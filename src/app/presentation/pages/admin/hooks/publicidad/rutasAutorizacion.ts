import { type RouteCatalogItem } from '@/app/services/routeService';
import { type InventarioFormularioRutaOpcion } from '@/app/services/inventario/inventarioAutorizacionTipos';
import { normalizeRoutePath } from '../publicidadPanelTipos';

/** Convierte los formularios autorizados de inventario al formato del catálogo de rutas. */
export const rutasDesdeFormularios = (formularios: InventarioFormularioRutaOpcion[] | undefined): RouteCatalogItem[] =>
  (formularios || []).map((route) => ({
    iud: route.id,
    path: normalizeRoutePath(route.path),
    layout: 'AdminLayout',
    component: String(route.component || ''),
    name: route.name || route.path,
    icon: null,
    tipoNodo: route.tipoNodo,
    tipoNodoId: null,
    accessType: [],
  } as RouteCatalogItem));
