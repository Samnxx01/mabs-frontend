import { useEffect, useMemo, useRef, useState } from 'react';
import { reconcileMenuExpansion, expandActiveMenuBranch } from '../adminMenuExpansion';
import { filtrarNodosFormulario } from '../adminSidebarFiltro';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../../providers/AuthProvider';
import { GOBERNANZA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { getAdminSidebarFallbackTree, getAdminSidebarTreeWithContext, invalidateSidebarCache, type AdminNavTreeItem } from '@/app/services/routeService';
import { normalizeRoutePath } from '@/app/services/routePathNormalizer';
import { type AdminSidebarProps } from '@/types/components';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { confirmarCerrarSesion } from '@/app/utils/confirmarCerrarSesion';
import { getAuthToken } from '@/app/services/sesionService';
import { iconByLabel } from '../AdminSidebarPartes';
import { MenuTreeItem } from './adminSidebarTipos';

/**
 * Convierte un nodo del árbol del servidor en un nodo del menú con su icono.
 * Es una función pura (no depende del estado del hook), por eso vive fuera del hook
 * y es una referencia estable para los efectos.
 */
const mapMenuNode = (node: AdminNavTreeItem): MenuTreeItem => ({
  id: node.id,
  label: node.label,
  path: node.path,
  component: node.component,
  icon: iconByLabel(node.label, node.path),
  tipoNodo: node.tipoNodo,
  tipoNodoCodigo: node.tipoNodoCodigo ?? node.tipoNodo,
  children: (node.children || []).map(mapMenuNode),
});

/**
 * Estado, efectos y acciones de AdminSidebar. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAdminSidebar(props: AdminSidebarProps) {
  const { setMobileOpen } = props;

  const navigate = useNavigate();

  const { logout } = useAuth();

  const location = useLocation();

  const currentPath = useRef(location.pathname);

  const previousPath = useRef(location.pathname);

  useEffect(() => { currentPath.current = location.pathname; }); // refleja la última versión sin escribir el ref durante el render

  const [dynamicTree, setDynamicTree] = useState<MenuTreeItem[]>([]);

  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  const [ayudaHubId, setAyudaHubId] = useState<string | null>(null);

  const [sidebarLogoUrl, setSidebarLogoUrl] = useState<string | null>(null);

  // Filtro por nombre y path: con texto, el menú lista solo nodos FORMULARIO y SUBFORMULARIO.
  const [filtroMenu, setFiltroMenu] = useState('');
  const filtrando = filtroMenu.trim().length > 0;
  const resultadosFiltro = useMemo(() => filtrarNodosFormulario(dynamicTree, filtroMenu), [dynamicTree, filtroMenu]);


  const closeDescendants = (
    nodes: MenuTreeItem[],
    targetId: string,
    state: Record<string, boolean>
  ): Record<string, boolean> => {
    const nextState = { ...state };

    const collapseBranch = (items: MenuTreeItem[]): void => {
      items.forEach((item) => {
        nextState[item.id] = false;
        if (item.children.length > 0) collapseBranch(item.children);
      });
    };

    const visit = (items: MenuTreeItem[]): boolean => {
      for (const item of items) {
        if (item.id === targetId) {
          collapseBranch(item.children);
          return true;
        }
        if (visit(item.children)) return true;
      }
      return false;
    };

    visit(nodes);
    return nextState;
  };


  useEffect(() => {
    let active = true;
    let requestVersion = 0;

    const loadDynamicMenu = async (): Promise<void> => {
      const request = ++requestVersion;
      try {
        const { tree: routes, actorTipo } = await getAdminSidebarTreeWithContext();
        if (!active || request !== requestVersion) return;
        if (!routes.length) {
          const fallbackTree = await getAdminSidebarFallbackTree(actorTipo);
          if (!active || request !== requestVersion) return;
          if (fallbackTree.length > 0) {
            const mapped = fallbackTree.map(mapMenuNode);
            setDynamicTree(mapped);
            setExpandedNodes(prev => reconcileMenuExpansion(mapped, prev, node =>
              normalizeRoutePath(node.path) === normalizeRoutePath(currentPath.current)));
          } else {
            setDynamicTree([]);
            setExpandedNodes({});
          }
          return;
        }
        const mapped = routes.map(mapMenuNode);
        setDynamicTree(mapped);
        setExpandedNodes(prev => reconcileMenuExpansion(mapped, prev, node =>
          normalizeRoutePath(node.path) === normalizeRoutePath(currentPath.current)));
      } catch (error) {
        console.error('Error cargando menu admin dinamico:', error);
      }
    };

    const onRoutesUpdated = (): void => {
      invalidateSidebarCache();
      void loadDynamicMenu();
    };
    // Cambios de permisos/herencias (aviso en vivo del servidor): el menú se vuelve a pedir sin recargar la página.
    let timerGobernanza: ReturnType<typeof setTimeout> | null = null;
    const onGobernanzaInvalidada = (): void => {
      if (timerGobernanza) clearTimeout(timerGobernanza);
      timerGobernanza = setTimeout(() => { timerGobernanza = null; onRoutesUpdated(); }, 400);
    };
    void loadDynamicMenu();
    window.addEventListener('admin-routes-updated', onRoutesUpdated);
    window.addEventListener(GOBERNANZA_BROWSER_EVENT, onGobernanzaInvalidada);
    return () => {
      active = false;
      if (timerGobernanza) clearTimeout(timerGobernanza);
      window.removeEventListener('admin-routes-updated', onRoutesUpdated);
      window.removeEventListener(GOBERNANZA_BROWSER_EVENT, onGobernanzaInvalidada);
    };
  }, []);


  // Se vuelve a pedir el logo cuando el admin lo cambia; si esa recarga falla se conserva el visible.
  const versionLogo = useVersionContenidoPublico('logos-corporativos');

  useEffect(() => {
    const tieneToken = typeof window !== 'undefined' && Boolean(String(getAuthToken() || '').trim());
    void fetchSplashLogo(tieneToken)
      .then((res) => setSidebarLogoUrl(resolveSplashLogoUrl(res?.logo)))
      .catch(() => { if (versionLogo === 0) setSidebarLogoUrl(null); });
  }, [versionLogo]);


  useEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    setExpandedNodes(prev => expandActiveMenuBranch(dynamicTree, prev, node =>
      normalizeRoutePath(node.path) === normalizeRoutePath(location.pathname)));
  }, [location.pathname, dynamicTree]);


  const toggleNode = (id: string): void => {
    setExpandedNodes((prev) => {
      if (prev[id]) {
        return closeDescendants(dynamicTree, id, { ...prev, [id]: false });
      }
      return { ...prev, [id]: true };
    });
  };


  const expandNode = (id: string): void => {
    setExpandedNodes((prev) => ({ ...prev, [id]: true }));
  };


  const handleLogout = async (): Promise<void> => {
    if (!(await confirmarCerrarSesion())) return;
    logout();
    navigate('/');
  };


  const handleMobileToggle = (open: boolean): void => {
    if (setMobileOpen) setMobileOpen(open);
  };

  return {
    navigate,
    location,
    toggleNode,
    expandNode,
    handleLogout,
    handleMobileToggle,
    dynamicTree,
    expandedNodes,
    ayudaHubId,
    setAyudaHubId,
    sidebarLogoUrl,
    filtroMenu,
    setFiltroMenu,
    filtrando,
    resultadosFiltro,
  };
}
