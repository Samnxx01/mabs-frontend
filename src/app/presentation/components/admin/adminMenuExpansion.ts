interface MenuNode {
  id: string;
  children: MenuNode[];
}

function activeBranches<T extends MenuNode>(nodes: T[], isActive: (node: T) => boolean): Set<string> {
  const active = new Set<string>();
  const visit = (node: T): boolean => {
    const childrenActive = (node.children as T[]).map(visit).some(Boolean);
    const matches = isActive(node) || childrenActive;
    if (matches && node.children.length) active.add(node.id);
    return matches;
  };
  nodes.forEach(visit);
  return active;
}

/** Una actualización del catálogo conserva las decisiones del usuario y elimina nodos retirados. */
export function reconcileMenuExpansion<T extends MenuNode>(
  nodes: T[], previous: Record<string, boolean>, isActive: (node: T) => boolean,
): Record<string, boolean> {
  const active = activeBranches(nodes, isActive);
  const next: Record<string, boolean> = {};
  const visit = (node: MenuNode) => {
    if (node.children.length) {
      next[node.id] = previous[node.id] ?? active.has(node.id);
      node.children.forEach(visit);
    }
  };
  nodes.forEach(visit);
  return next;
}

/** Al navegar, abre el recorrido del destino sin cerrar otras secciones. */
export function expandActiveMenuBranch<T extends MenuNode>(
  nodes: T[], previous: Record<string, boolean>, isActive: (node: T) => boolean,
): Record<string, boolean> {
  const next = { ...previous };
  activeBranches(nodes, isActive).forEach(id => { next[id] = true; });
  return next;
}
