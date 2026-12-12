/** Operaciones puras sobre el árbol del panel admin: conversión, recorrido y filtrado por ids/paths. */
import { normalizeRoutePath, toRelativeRoutePath } from '../routePathNormalizer';
import { resolverTipoNodoMenu, type TipoNodoCatalogo } from '@/app/utils/tipoNodoMenu';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import { normalizeAdminRouteComponent } from './clasificacionRutas';
import type { AdminActorTipo, AdminNavTreeItem, AdminRouteConfig, RouteCatalogRow, RouteTreeResponse } from './rutasTipos';

/** Aplana el árbol de rutas del router (cada nodo sin sus hijos). */
export const flattenAdminRoutes = (routes: AdminRouteConfig[] = []): AdminRouteConfig[] => {
    const flat: AdminRouteConfig[] = [];
    const walk = (items: AdminRouteConfig[] = []): void => {
        items.forEach((item) => {
            flat.push({ path: item.path, component: item.component });
            if (Array.isArray(item.children) && item.children.length > 0) {
                walk(item.children);
            }
        });
    };
    walk(routes);
    return flat;
};

const toAdminAppPath = (path: string): string => {
    const normalized = normalizeRoutePath(path);
    if (normalized === '/') return '/admin';
    return normalized.startsWith('/admin/')
        ? normalized
        : `/admin/${toRelativeRoutePath(normalized)}`;
};

/** Nodo mínimo recorrible del árbol de rutas (los hijos repiten la misma forma). */
type NodoRutaRecorrible = { path: string; component?: string; children?: NodoRutaRecorrible[] };

/** Primer path navegable del árbol (se prefieren los hijos a su contenedor), ya con prefijo `/admin`. */
export const findFirstAuthorizedAdminPath = (nodes: NodoRutaRecorrible[] = []): string | null => {
    for (const node of nodes) {
        const children = Array.isArray(node.children) ? node.children : [];
        const childPath = findFirstAuthorizedAdminPath(children);
        if (childPath) return childPath;

        const nodePath = String(node.path || '').trim();
        if (nodePath) {
            return toAdminAppPath(nodePath);
        }
    }
    return null;
};

export const isFormularioNode = (node: { tipoNodo?: string | null; children?: unknown[] }): boolean =>
    String(node?.tipoNodo || '').trim().toUpperCase() === 'FORMULARIO';

/** Para actores distintos de SUPERADMIN/CLIENTE descarta las raíces FORMULARIO sin hijos. */
export const filterRootsByActorTipo = (roots: AdminNavTreeItem[], actorTipo: AdminActorTipo): AdminNavTreeItem[] => {
    // SUPERADMIN y CLIENTE: devolver todos los nodos sin filtrar por tipoNodo.
    // Para CLIENTE el backend puede devolver nodos FORMULARIO planos (sin hijos);
    // filtrarlos aquí vacía el árbol antes de que la herencia pueda actuar.
    if (actorTipo === 'SUPERADMIN' || actorTipo === 'CLIENTE') return roots;
    return roots.filter((node) => !isFormularioNode(node) || (Array.isArray(node.children) && node.children.length > 0));
};

/** Conjuntos de ids y paths presentes en el catálogo que la API autorizó. */
export const buildAllowedRouteLookup = (routes: RouteCatalogRow[] | null | undefined): { ids: Set<string>; paths: Set<string> } => {
    const ids = new Set<string>();
    const paths = new Set<string>();

    if (!Array.isArray(routes)) {
        return { ids, paths };
    }

    routes.forEach((route) => {
        const routeId = String(route._id || route.iud || '').trim();
        if (routeId) ids.add(routeId);
        const routePath = normalizeRoutePath(String(route.path || '').trim());
        if (routePath) paths.add(routePath);
    });

    return { ids, paths };
};

/** Conserva los nodos permitidos y los contenedores con hijos permitidos. */
export const filterTreeByAllowedRoutes = (
    nodes: AdminNavTreeItem[],
    allowedIds: Set<string>,
    allowedPaths: Set<string>
): AdminNavTreeItem[] => {
    return nodes.reduce<AdminNavTreeItem[]>((filtered, node) => {
        const children = filterTreeByAllowedRoutes(node.children || [], allowedIds, allowedPaths);
        const nodeId = String(node.id || '').trim();
        const nodePath = normalizeRoutePath(node.path);
        const allowed = (nodeId && allowedIds.has(nodeId)) || (nodePath && allowedPaths.has(nodePath));

        if (!allowed && children.length === 0) {
            return filtered;
        }

        // Una vista (FORMULARIO) sin permiso no se muestra aunque cuelgue de ella una vista permitida:
        // solo se conservan sus hijos autorizados. Los nodos contenedor (módulo/carpeta) sí se mantienen.
        if (!allowed && isFormularioNode(node)) {
            filtered.push(...children);
            return filtered;
        }

        filtered.push({ ...node, children });
        return filtered;
    }, []);
};

/** Convierte la respuesta del árbol backend a nodos del sidebar, ordenados por `order`. */
export const mapTreeNodes = (nodes: RouteTreeResponse['data']): AdminNavTreeItem[] => {
    const mapper = (node: unknown): AdminNavTreeItem => {
        const rutaNodo = String(leerProp(node, 'path') || '');
        const tipoNodoId = leerProp(node, 'tipoNodoId');
        const tipoNodoTexto = leerProp(node, 'tipoNodo');
        const hijos = leerProp(node, 'children');
        return {
            id: String(leerProp(node, '_id') || leerProp(node, 'iud') || ''),
            path: normalizeRoutePath(rutaNodo),
            label: String(leerProp(node, 'name') || ''),
            component: normalizeAdminRouteComponent(String(leerProp(node, 'component') || ''), normalizeRoutePath(rutaNodo)),
            order: Number(leerProp(node, 'order') ?? 0),
            tipoNodo: String(leerProp(tipoNodoId, 'codigo') || tipoNodoTexto || '').toUpperCase(),
            tipoNodoCodigo: resolverTipoNodoMenu(tipoNodoId as TipoNodoCatalogo, tipoNodoTexto as string | null | undefined),
            children: Array.isArray(hijos) ? hijos.map(mapper) : []
        };
    };

    return Array.isArray(nodes)
        ? nodes.map(mapper).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        : [];
};
