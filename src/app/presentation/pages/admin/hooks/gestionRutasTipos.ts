import { type Route } from '@/app/services/routesService';
import { type GestionRutasToolbarMode } from '@/app/presentation/pages/admin/components/GestionRutasToolbarParametrizacion';

/** Tipos y constantes de la pantalla Gestión de Rutas (separados del componente y del hook). */
export type NodeTypeRef = string;

/** Ruta tal como la devuelve el backend: además de `Route` trae ancestros, raíz y el tipo de nodo poblado. */
export type RutaPoblada = Omit<Route, 'tipoNodoId'> & {
  ancestors?: unknown[];
  root?: unknown;
  tipoNodoId?: string | null | { _id?: string; iud?: string; codigo?: string; nombre?: string; order?: number };
};

export interface RouteTreeNode extends Route {
  id: string;
  children: RouteTreeNode[];
}

export interface RouteTableRow {
  node: RouteTreeNode;
  depth: number;
  hasChildren: boolean;
}

/** Jerarquía materializada en countertiponodorutas (tiponodorutas ↔ rutaseguridads). */
export interface CounterRouteIndex {
  parentByRouteId: Record<string, string | null>;
  nivelOrderByRouteId: Record<string, number>;
  tipoNodoIdByRouteId: Record<string, string>;
}

export const EMPTY_COUNTER_ROUTE_INDEX: CounterRouteIndex = {
  parentByRouteId: {},
  nivelOrderByRouteId: {},
  tipoNodoIdByRouteId: {},
};

export interface NodeTypeFormState {
  codigoCatalogoId: string;
  codigo: string;
  nombre: string;
  descripcion: string;
}

export interface AccessTypeFormState {
  accessType: string;
  layout: string;
}

export interface SubFormFormState {
  name: string;
  padreId: string;
  tipoNodoId: string;
  component: string;
  path: string;
  accessType: string[];
  acciones: string[];
}

export interface NodeTypeCodeOption {
  iud: string;
  codigo: string;
  source: 'catalogo' | 'codigoNodo';
  tenantCorporativoId?: string | null;
  perfilCorporativoId?: string | null;
}

export interface GestionRutasToolbarPolicy {
  mode?: GestionRutasToolbarMode | string;
  actionIds?: string[];
  rowActionIds?: string[];
  canList?: boolean;
  canCreate?: boolean;
  canManage?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

