import { useMemo, useState } from 'react';
import { resolveRouteId } from '../gestionRutasResolvers';
import { type Route, type TipoNodoRuta } from '@/app/services/routesService';
import { getComponentLabel } from '@/app/router/componentRegistry';
import { RouteTreeNode, RouteTableRow } from '../gestionRutasTipos';
import type { useGestionRutasContadorJerarquia } from '../useGestionRutasContadorJerarquia';
import { useAjustarAlCambiar } from '../useAjustarAlCambiar';

/** Índice de jerarquía construido a partir de los contadores de rutas. */
type CounterRouteIndex = ReturnType<typeof useGestionRutasContadorJerarquia>['counterRouteIndex'];

type Opciones = {
  routes: Route[];
  nodeTypes: TipoNodoRuta[];
  counterRouteIndex: CounterRouteIndex;
  resolveTableParentId: (route: Route) => string | null;
  routeMatchesTypeFilter: (route: Route, filterValue: string) => boolean;
};

/** Árbol de rutas y filas de la tabla, con sus filtros y nodos desplegados. */
export function useTablaRutas({ routes, nodeTypes, counterRouteIndex, resolveTableParentId, routeMatchesTypeFilter }: Opciones) {
  const [expandedTableNodes, setExpandedTableNodes] = useState<Record<string, boolean>>({});
  const [nameFilter, setNameFilter] = useState<string>('');
  const [componentFilter, setComponentFilter] = useState<string>('');
  const [nodeTypeFilter, setNodeTypeFilter] = useState<string>('ALL');

  const treeNodes = useMemo(() => {
    const activeRoutes = routes.filter((route) => route.estadoRuta !== false);
    const map = new Map<string, RouteTreeNode>();
    const roots: RouteTreeNode[] = [];

    activeRoutes.forEach((route) => {
      const id = resolveRouteId(route);
      map.set(id, { ...route, id, children: [] });
    });

    map.forEach((node) => {
      const parentId = resolveTableParentId(node as Route);
      if (parentId && map.has(parentId)) {
        map.get(parentId)?.children.push(node);
      } else {
        roots.push(node);
      }
    });

    const sortNodes = (nodes: RouteTreeNode[]): void => {
      nodes.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      nodes.forEach((child) => sortNodes(child.children));
    };
    sortNodes(roots);
    return roots;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- resolveTableParentId se recrea en cada render; counterRouteIndex es la entrada real que lo cambia (incluirla en deps recalcularía el árbol siempre)
  }, [routes, counterRouteIndex]);

  const tableTreeNodes = useMemo(() => {
    const map = new Map<string, RouteTreeNode>();
    const roots: RouteTreeNode[] = [];

    routes.forEach((route) => {
      const id = resolveRouteId(route);
      map.set(id, { ...route, id, children: [] });
    });

    map.forEach((node) => {
      const parentId = resolveTableParentId(node as Route);
      if (parentId && map.has(parentId)) {
        map.get(parentId)?.children.push(node);
      } else {
        roots.push(node);
      }
    });

    const sortNodes = (nodes: RouteTreeNode[]): void => {
      nodes.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      nodes.forEach((child) => sortNodes(child.children));
    };
    sortNodes(roots);
    return roots;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- resolveTableParentId se recrea en cada render; counterRouteIndex es la entrada real que lo cambia (incluirla en deps recalcularía el árbol siempre)
  }, [routes, counterRouteIndex]);

  // Los nodos con hijos nacen expandidos: se ajusta durante el render cuando cambia el árbol (sin cascada desde el efecto).
  useAjustarAlCambiar([tableTreeNodes], () => {
    setExpandedTableNodes((prev) => {
      const next = { ...prev };
      const walk = (nodes: RouteTreeNode[]): void => {
        nodes.forEach((node) => {
          if (node.children.length > 0 && next[node.id] === undefined) {
            next[node.id] = true;
          }
          walk(node.children);
        });
      };
      walk(tableTreeNodes);
      return next;
    });
  }, { incluirMontaje: true });

  const tableRows = useMemo(() => {
    const rows: RouteTableRow[] = [];
    const normalizedFilter = String(nameFilter || '').trim().toLowerCase();
    const isNameFiltering = normalizedFilter.length > 0;
    const normalizedComponentFilter = componentFilter.trim().toLowerCase();
    const normalizedTypeFilter = String(nodeTypeFilter || 'ALL');
    const isTypeFiltering = normalizedTypeFilter !== 'ALL';
    const isFiltering = isNameFiltering || isTypeFiltering || Boolean(normalizedComponentFilter);

    const walkVisible = (nodes: RouteTreeNode[], depth = 0): void => {
      nodes.forEach((node) => {
        const hasChildren = node.children.length > 0;
        rows.push({ node, depth, hasChildren });
        if (hasChildren && expandedTableNodes[node.id] !== false) {
          walkVisible(node.children, depth + 1);
        }
      });
    };

    if (!isFiltering) {
      walkVisible(tableTreeNodes);
      return rows;
    }

    // Con filtro: ancestros + coincidencias; respeta colapsar igual que sin filtro
    const includedIds = new Set<string>();
    const markIncluded = (nodes: RouteTreeNode[]): boolean => {
      let anyIncluded = false;
      for (const node of nodes) {
        const matchesName = !isNameFiltering || [
          node.name,
          node.path,
          node.component,
          getComponentLabel(node.component),
        ].some((v) => String(v || '').toLowerCase().includes(normalizedFilter));
        const matchesType = !isTypeFiltering || routeMatchesTypeFilter(node as Route, normalizedTypeFilter);
        const matchesComponent = !normalizedComponentFilter || String(node.component || '').toLowerCase().includes(normalizedComponentFilter);
        const selfMatches = matchesName && matchesType && matchesComponent;
        const childrenIncluded = node.children.length > 0 && markIncluded(node.children);
        if (selfMatches || childrenIncluded) {
          includedIds.add(node.id);
          anyIncluded = true;
        }
      }
      return anyIncluded;
    };
    markIncluded(tableTreeNodes);

    const walkFiltered = (nodes: RouteTreeNode[], depth = 0): void => {
      for (const node of nodes) {
        if (!includedIds.has(node.id)) continue;
        const hasChildren = node.children.length > 0;
        rows.push({ node, depth, hasChildren });
        if (hasChildren && expandedTableNodes[node.id] !== false) {
          walkFiltered(node.children, depth + 1);
        }
      }
    };
    walkFiltered(tableTreeNodes);
    return rows;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- routeMatchesTypeFilter se recrea en cada render; nodeTypes y counterRouteIndex son sus entradas reales (incluirla relanzaría el efecto en bucle)
  }, [tableTreeNodes, expandedTableNodes, nameFilter, componentFilter, nodeTypeFilter, nodeTypes, counterRouteIndex]);

  const toggleTableNode = (id: string): void => {
    setExpandedTableNodes((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  // Con filtros activos se expanden los ancestros de lo que coincide (durante el render, sin cascada desde el efecto).
  // routeMatchesTypeFilter se recrea en cada render; nodeTypes y counterRouteIndex son sus entradas reales.
  useAjustarAlCambiar([nameFilter, componentFilter, nodeTypeFilter, tableTreeNodes, nodeTypes, counterRouteIndex], () => {
    const normalizedFilter = String(nameFilter || '').trim().toLowerCase();
    const isNameFiltering = normalizedFilter.length > 0;
    const normalizedComponentFilter = componentFilter.trim().toLowerCase();
    const normalizedTypeFilter = String(nodeTypeFilter || 'ALL');
    const isTypeFiltering = normalizedTypeFilter !== 'ALL';
    if (!isNameFiltering && !isTypeFiltering && !normalizedComponentFilter) return;

    const includedIds = new Set<string>();
    const markIncluded = (nodes: RouteTreeNode[]): boolean => {
      let anyIncluded = false;
      for (const node of nodes) {
        const matchesName = !isNameFiltering || [
          node.name,
          node.path,
          node.component,
          getComponentLabel(node.component),
        ].some((v) => String(v || '').toLowerCase().includes(normalizedFilter));
        const matchesType = !isTypeFiltering || routeMatchesTypeFilter(node as Route, normalizedTypeFilter);
        const matchesComponent = !normalizedComponentFilter || String(node.component || '').toLowerCase().includes(normalizedComponentFilter);
        const selfMatches = matchesName && matchesType && matchesComponent;
        const childrenIncluded = node.children.length > 0 && markIncluded(node.children);
        if (selfMatches || childrenIncluded) {
          includedIds.add(node.id);
          anyIncluded = true;
        }
      }
      return anyIncluded;
    };
    markIncluded(tableTreeNodes);

    const parentByChild = new Map<string, string>();
    const indexParents = (nodes: RouteTreeNode[], parentId: string | null = null): void => {
      nodes.forEach((node) => {
        if (parentId) parentByChild.set(node.id, parentId);
        indexParents(node.children, node.id);
      });
    };
    indexParents(tableTreeNodes);

    setExpandedTableNodes((prev) => {
      const next = { ...prev };
      includedIds.forEach((id) => {
        let current: string | undefined = id;
        while (current) {
          next[current] = true;
          current = parentByChild.get(current);
        }
      });
      return next;
    });
  }, { incluirMontaje: true });

  return {
    treeNodes,
    tableRows,
    toggleTableNode,
    expandedTableNodes,
    nameFilter,
    setNameFilter,
    componentFilter,
    setComponentFilter,
    nodeTypeFilter,
    setNodeTypeFilter,
  };
}
