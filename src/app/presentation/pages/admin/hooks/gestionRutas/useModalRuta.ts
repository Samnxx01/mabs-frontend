import { useEffect } from 'react';
import { resolveRouteId, resolveNodeTypeId, resolveActionIds, resolveParentId, slugify, normalizePath, joinPath, resolveInheritedRouteId } from '../gestionRutasResolvers';
import { type Route, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import type { useEstadoFormularioRuta } from './useEstadoFormularioRuta';
import type { crearTiposRuta } from './tiposRuta';

type Opciones = {
  formulario: ReturnType<typeof useEstadoFormularioRuta>;
  tipos: ReturnType<typeof crearTiposRuta>;
  routes: Route[];
  nodeTypes: TipoNodoRuta[];
  accessTypes: AccessTypeOption[];
  counterJerarquiaSuites: Route[];
  counterJerarquiaModulos: Route[];
  resolveTableParentId: (route: Route) => string | null;
  findRouteByAnyId: (id: string | null | undefined) => Route | undefined;
  resolveAccessTypeIds: (route: Route) => string[];
  getAccessTypeCodesFromRoute: (route: Route) => string[];
};

/** Abre y cierra el modal de ruta y vuelca en el borrador la ruta que se edita. */
export function useModalRuta({
  formulario: estadoFormulario, tipos, routes, nodeTypes, accessTypes, counterJerarquiaSuites, counterJerarquiaModulos,
  resolveTableParentId, findRouteByAnyId, resolveAccessTypeIds, getAccessTypeCodesFromRoute,
}: Opciones) {
  const {
    isModalOpen, setIsModalOpen, editingRoute, setEditingRoute, creationType, setCreationType,
    selectedSuiteIdForForm, setSelectedSuiteIdForForm, selectedSuiteIdForSubForm, setSelectedSuiteIdForSubForm,
    setSelectedModuloIdForSubForm, setParentSelectSearch, setSuiteSelectSearch, formularioPadreId, setFormularioPadreId,
    editHierarchyTouched, setEditHierarchyTouched, initialEditHierarchyRef, formData, setFormData,
  } = estadoFormulario;
  const {
    getTypeById, suiteType, moduloType, formularioType, subFormularioType, suiteOrder,
    resolveTypeIdForRoute, resolveTypeOrderForRoute, isSuiteTypeRoute,
  } = tipos;

  const buildPathByContext = (name: string, parentId: string | null | undefined, nodeOrder: number): string => {
    const leaf = slugify(name);
    if (!leaf) return '';
    if (nodeOrder <= suiteOrder) return `/${leaf}`;
    if (!parentId) return '';
    const parent = findRouteByAnyId(String(parentId || ''));
    const parentPath = normalizePath(parent?.path || '/');
    return joinPath(parentPath, leaf);
  };

  const resolveHierarchyPathForDraft = (
    name: string,
    parentId: string | null | undefined,
    nodeOrder: number,
    fallbackPath = ''
  ): string => {
    if (nodeOrder <= suiteOrder) {
      return fallbackPath ? normalizePath(fallbackPath) : buildPathByContext(name, null, nodeOrder);
    }

    const derived = buildPathByContext(name, parentId, nodeOrder);
    if (derived) return derived;
    return fallbackPath ? normalizePath(fallbackPath) : '';
  };

  const inferSuiteIdFromPath = (path: string): string => {
    const norm = normalizePath(path);
    if (!norm) return '';
    const candidates = routes
      .filter((r) => isSuiteTypeRoute(r))
      .filter((r) => {
        const suitePath = normalizePath(r.path || '');
        return suitePath && suitePath !== '/' && norm.startsWith(`${suitePath}/`);
      })
      .sort((a, b) => normalizePath(b.path || '').length - normalizePath(a.path || '').length);
    return candidates[0] ? resolveRouteId(candidates[0]) : '';
  };

  const resetRouteForm = (typeId?: string): void => {
    const resolvedTypeId = String(typeId || creationType || resolveNodeTypeId(formularioType) || '');
    const resolvedType = getTypeById(resolvedTypeId);
    setFormData({
      name: '',
      path: '',
      component: '',
      layout: 'AdminLayout',
      tipoNodo: String(resolvedType?.codigo || ''),
      tipoNodoId: String(resolvedType ? resolveNodeTypeId(resolvedType) : ''),
      padreId: null,
      heredaDeRuta: null,
      mostrarEnNavbarPublico: false,
      mostrarEnSidebar: false,
      mostrarEnMenuUsuario: false,
      tiquetaNavb: null,
      menuUsuarioLabel: '',
      menuUsuarioOrder: 0,
      accessType: [],
      acciones: [],
    });
  };

  const applyRouteToForm = (route: Route): void => {
    const routeTypeId = resolveTypeIdForRoute(route);
    const routeTypeOrder = resolveTypeOrderForRoute(route, routeTypeId);
    const routeParentId = resolveTableParentId(route);
    const parentRoute = routeParentId ? findRouteByAnyId(routeParentId) : undefined;
    const moduloOrder = Number(moduloType?.order ?? 2);
    const formularioOrderValue = Number(formularioType?.order ?? 3);
    const subFormOrder = Number(subFormularioType?.order ?? 4);

    let suiteForForm = '';
    let moduloForSubForm = '';
    let padreForForm = routeParentId || '';

    if (routeTypeOrder === moduloOrder) {
      padreForForm = routeParentId || inferSuiteIdFromPath(route.path || '');
      suiteForForm = padreForForm;
    } else if (routeTypeOrder === formularioOrderValue) {
      padreForForm = routeParentId || '';
      suiteForForm = parentRoute
        ? (resolveTableParentId(parentRoute) || resolveParentId(parentRoute) || '')
        : '';
      if (!suiteForForm) suiteForForm = inferSuiteIdFromPath(route.path || '');
    } else if (routeTypeOrder === subFormOrder) {
      padreForForm = routeParentId || '';
      const formulario = parentRoute;
      const modulo = formulario
        ? findRouteByAnyId(resolveTableParentId(formulario) || resolveParentId(formulario) || '')
        : undefined;
      moduloForSubForm = modulo ? resolveRouteId(modulo) : '';
      suiteForForm = modulo
        ? (resolveTableParentId(modulo) || resolveParentId(modulo) || '')
        : '';
      if (!suiteForForm) suiteForForm = inferSuiteIdFromPath(route.path || '');
    }

    if (suiteForForm) {
      const suiteRoute = findRouteByAnyId(suiteForForm);
      if (suiteRoute) suiteForForm = resolveRouteId(suiteRoute);
    }
    if (moduloForSubForm) {
      const moduloRoute = findRouteByAnyId(moduloForSubForm);
      if (moduloRoute) moduloForSubForm = resolveRouteId(moduloRoute);
    }
    if (padreForForm) {
      const resolvedParent = findRouteByAnyId(padreForForm);
      if (resolvedParent) padreForForm = resolveRouteId(resolvedParent);
    }

    setSelectedSuiteIdForForm(routeTypeOrder === formularioOrderValue ? suiteForForm : '');
    if (routeTypeOrder === subFormOrder) {
      setSelectedSuiteIdForSubForm(suiteForForm);
      setSelectedModuloIdForSubForm(moduloForSubForm);
    } else {
      setSelectedSuiteIdForSubForm('');
      setSelectedModuloIdForSubForm('');
    }
    if (routeTypeOrder === formularioOrderValue) {
      setFormularioPadreId(padreForForm || '');
    } else {
      setFormularioPadreId('');
    }

    if (!editHierarchyTouched) {
      initialEditHierarchyRef.current = {
        suiteId: routeTypeOrder === formularioOrderValue || routeTypeOrder === subFormOrder
          ? suiteForForm
          : '',
        padreId: routeTypeOrder === formularioOrderValue ? padreForForm : '',
      };
    }

    const typeDoc = getTypeById(routeTypeId);
    const existingPath = String(route.path || '').trim();
    const routeAccessIds = resolveAccessTypeIds(route);
    const routeAccessCodes = getAccessTypeCodesFromRoute(route);
    setFormData({
      name: route.name,
      path: resolveHierarchyPathForDraft(route.name, padreForForm, routeTypeOrder, existingPath),
      component: String(route.component || ''),
      layout: route.layout,
      tipoNodo: String(typeDoc?.codigo || route.tipoNodo || ''),
      tipoNodoId: routeTypeId,
      padreId: padreForForm,
      heredaDeRuta: resolveInheritedRouteId(route),
      mostrarEnNavbarPublico: routeAccessCodes.includes('PUBLIC') && route?.mostrarEnNavbarPublico === true,
      mostrarEnSidebar: routeAccessCodes.includes('PRIVATE') && route?.mostrarEnSidebar === true,
      mostrarEnMenuUsuario: route?.mostrarEnMenuUsuario === true,
      tiquetaNavb: route?.tiquetaNavb || null,
      menuUsuarioLabel: route?.menuUsuarioLabel || '',
      menuUsuarioOrder: Number(route?.menuUsuarioOrder ?? 0),
      accessType: routeAccessIds,
      acciones: resolveActionIds(route),
    });
  };

  const openRouteModal = async (route?: Route, forceTypeId?: string): Promise<void> => {
    setParentSelectSearch('');
    setSuiteSelectSearch('');
    setEditHierarchyTouched(false);
    initialEditHierarchyRef.current = { suiteId: '', padreId: '' };
    if (route) {
      setIsModalOpen(true);
      setEditingRoute(route);
      return;
    }
    const typeId = String(forceTypeId || resolveNodeTypeId(formularioType) || '');
    setCreationType(typeId);
    setEditingRoute(null);
    setSelectedSuiteIdForForm('');
    setSelectedSuiteIdForSubForm('');
    setSelectedModuloIdForSubForm('');
    resetRouteForm(typeId);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (!isModalOpen || !editingRoute || editHierarchyTouched) return;
    const needsTipo = !String(formData.tipoNodoId || '').trim();
    const needsPadre = !String(formData.padreId || '').trim()
      && !String(formularioPadreId || '').trim()
      && !String(selectedSuiteIdForForm || selectedSuiteIdForSubForm || '').trim()
      && resolveTypeOrderForRoute(editingRoute) > Number(suiteType?.order ?? 1);
    const needsAccess = !Array.isArray(formData.accessType) || formData.accessType.length === 0;
    const catalogsReady = nodeTypes.length > 0 && routes.length > 0;
    if (
      catalogsReady
      && ((needsTipo && nodeTypes.length > 0) || needsPadre || (needsAccess && accessTypes.length > 0))
    ) {
      applyRouteToForm(editingRoute);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- applyRouteToForm, formData y resolveTypeOrderForRoute se recrean en cada render; el efecto solo debe correr cuando cambian los catálogos y la selección listados (agregarlos lo relanzaría en cada render)
  }, [
    isModalOpen,
    editingRoute,
    editHierarchyTouched,
    nodeTypes.length,
    accessTypes.length,
    routes.length,
    counterJerarquiaSuites.length,
    counterJerarquiaModulos.length,
    formularioPadreId,
    selectedSuiteIdForForm,
    selectedSuiteIdForSubForm,
  ]);

  const closeRouteModal = (): void => {
    setIsModalOpen(false);
    setEditingRoute(null);
    setEditHierarchyTouched(false);
    initialEditHierarchyRef.current = { suiteId: '', padreId: '' };
    setSelectedSuiteIdForForm('');
    setSelectedSuiteIdForSubForm('');
    setSelectedModuloIdForSubForm('');
    setFormularioPadreId('');
    setParentSelectSearch('');
    setSuiteSelectSearch('');
    resetRouteForm();
  };

  return { openRouteModal, closeRouteModal };
}
