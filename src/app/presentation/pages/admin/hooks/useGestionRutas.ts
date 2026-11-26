import { useGestionRutasTiposNodo } from './useGestionRutasTiposNodo';
import { useGestionRutasContadorJerarquia } from './useGestionRutasContadorJerarquia';
import { useGestionRutasSubFormulario } from './useGestionRutasSubFormulario';
import { useGestionRutasTiposAcceso } from './useGestionRutasTiposAcceso';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveRouteId, resolveNodeTypeId, resolveActionIds, resolveParentId, resolveRouteParentIdFromDoc, getRouteIdentitySet, slugify, normalizePath, normalizeNodeTypeCode, joinPath, getSuiteLabel, matchesNodeOptionSearch, resolveInheritedRouteId, handlePreviewRoute } from './gestionRutasResolvers';
import { toast } from 'react-toastify';
import { invalidateSidebarCache } from '@/app/services/routeService';
import { iniciarGraciaRedireccion } from '@/app/router/redireccionRutasGuard';
import { getAllRoutes, updateRoute, deleteRoute, toggleRouteStatus, getTiposNodoRuta, getTiposNodoRutaOpciones, getAccessTypes, getJerarquiaOpcionesFromCounter, type Route, type CreateRouteDto, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import { swalFire } from '@/lib/sweetalert';

import { getComponentLabel } from '@/app/router/componentRegistry';
import { persistHybridSpaPath } from '@/app/services/api';
import { useGestionRutasUsuarios } from './useGestionRutasUsuarios';
import { type GestionRutasToolbarDraft, type GestionRutasToolbarMode } from '@/app/presentation/pages/admin/components/GestionRutasToolbarParametrizacion';
import { buildGestionRutasToolbarCatalog, buildRouteRowActionCatalog, GESTION_RUTAS_TOOLBAR_ACTION_IDS } from '@/app/presentation/actions';
import { type ActionId } from '@/app/presentation/actions';
import { NodeTypeRef, RouteTreeNode, RouteTableRow, GestionRutasToolbarPolicy } from './gestionRutasTipos';

/**
 * Estado, efectos y acciones de la pantalla Gestión de Rutas (catálogos, árbol, tabla, modales de ruta,
 * tipos de nodo, tipos de acceso, subformularios y toolbar). Las llamadas HTTP van por `routesService`
 * y los demás servicios; el componente solo pinta.
 */
export function useGestionRutas() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [nodeTypes, setNodeTypes] = useState<TipoNodoRuta[]>([]);
  const [subFormCodeOptions, setSubFormCodeOptions] = useState<TipoNodoRuta[]>([]);
  const [accessTypes, setAccessTypes] = useState<AccessTypeOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [toolbarPolicy, setToolbarPolicy] = useState<GestionRutasToolbarPolicy | null>(null);
  const [toolbarDraft, setToolbarDraft] = useState<GestionRutasToolbarDraft | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isTreeModalOpen, setIsTreeModalOpen] = useState<boolean>(false);
  const {
    isNodeTypeModalOpen,
    setIsNodeTypeModalOpen,
    isNodeTypeCodeModalOpen,
    setIsNodeTypeCodeModalOpen,
    nodeTypeSubmitting,
    savingNodeTypeCode,
    nodeTypeToDelete,
    setNodeTypeToDelete,
    catalogoCodigoToDelete,
    setCatalogoCodigoToDelete,
    deletingCatalogoCodigo,
    nodeTypeForm,
    setNodeTypeForm,
    nodeTypeCodeTouched,
    nodeTypeCodeDraft,
    setNodeTypeCodeDraft,
    savedNodeTypeCode,
    setSavedNodeTypeCode,
    editingNodeTypeId,
    editingNodeTypeOrder,
    setEditingNodeTypeOrder,
    perfilesCorporativos,
    loadingPerfilesCorporativos,
    selectedPerfilCorporativoId,
    setSelectedPerfilCorporativoId,
    catalogoCodigoOptions,
    loadingCatalogoCodigo,
    resetNodeTypeForm,
    startEditNodeType,
    handleCreateNodeType,
    handleDeactivateNodeType,
    confirmDeleteNodeType,
    confirmDeleteCatalogoCodigo,
    openNodeTypeCodeModal,
    saveNodeTypeCode,
    applyNodeTypeCode,
  } = useGestionRutasTiposNodo({
    loadNodeTypes: () => loadNodeTypes(),
    loadSubFormCodeOptions: () => loadSubFormCodeOptions(),
    getNextNodeTypeOrder: () => nextNodeTypeOrder,
    getNodeTypeCodeExists: () => nodeTypeCodeExists,
  });
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [creationType, setCreationType] = useState<NodeTypeRef>('');
  const [selectedSuiteIdForForm, setSelectedSuiteIdForForm] = useState<string>('');
  const [selectedSuiteIdForSubForm, setSelectedSuiteIdForSubForm] = useState<string>('');
  const [selectedModuloIdForSubForm, setSelectedModuloIdForSubForm] = useState<string>('');
  const [expandedTableNodes, setExpandedTableNodes] = useState<Record<string, boolean>>({});
  const [nameFilter, setNameFilter] = useState<string>('');
  const [componentFilter, setComponentFilter] = useState<string>('');
  const [nodeTypeFilter, setNodeTypeFilter] = useState<string>('ALL');
  const [parentSelectSearch, setParentSelectSearch] = useState<string>('');
  const [, setSuiteSelectSearch] = useState<string>('');
  const [routesActorTipo, setRoutesActorTipo] = useState<string>('UNKNOWN');
  const [routesSourceCollection, setRoutesSourceCollection] = useState<string>('');
  const [formularioPadreId, setFormularioPadreId] = useState<string>('');
  const [editHierarchyTouched, setEditHierarchyTouched] = useState<boolean>(false);
  const initialEditHierarchyRef = useRef<{ suiteId: string; padreId: string }>({ suiteId: '', padreId: '' });
  const {
    counterJerarquiaSuites,
    setCounterJerarquiaSuites,
    counterJerarquiaModulos,
    setCounterJerarquiaModulos,
    counterJerarquiaFormularios,
    setCounterJerarquiaFormularios,
    counterRouteIndex,
    syncingCounterJerarquia,
    migratingNodeTypes,
    migracionResult,
    setMigracionResult,
    loadCounterRouteIndex,
    handleSincronizarCounterJerarquia,
    handleMigrarTipoNodoRutas,
  } = useGestionRutasContadorJerarquia({
    selectedSuiteIdForForm,
    selectedSuiteIdForSubForm,
    selectedModuloIdForSubForm,
    resolveTypeIdForRoute: (route) => resolveTypeIdForRoute(route),
    loadRoutes: () => loadRoutes(),
  });

  // Modal edición de usuarios


  const [formData, setFormData] = useState<CreateRouteDto>({
    name: '',
    path: '',
    component: '',
    layout: 'AdminLayout',
    tipoNodo: '',
    tipoNodoId: '',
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

  useEffect(() => {
    persistHybridSpaPath();

    const reloadCatalogos = (): void => {
      void Promise.all([
        loadRoutes(),
        loadNodeTypes(),
        loadSubFormCodeOptions(),
        loadAccessTypes(),
      ]);
    };

    reloadCatalogos();
    window.addEventListener('mabs-auth-changed', reloadCatalogos);
    return () => window.removeEventListener('mabs-auth-changed', reloadCatalogos);
  }, []);

  const resolveAccessTypeIds = (route: Route, catalog: AccessTypeOption[] = accessTypes): string[] => {
    const raw = (route as any)?.accessType;
    let ids: string[] = [];
    if (Array.isArray(raw)) {
      ids = raw.map((item) => normalizeMongoId(item)).filter(Boolean);
    } else if (typeof raw === 'string') {
      ids = [String(raw).trim()].filter(Boolean);
    } else if (raw) {
      ids = [normalizeMongoId(raw)].filter(Boolean);
    }

    if (ids.length > 0) return [...new Set(ids)];

    const layoutNorm = String(route?.layout || '')
      .replace(/\//g, '')
      .trim()
      .toUpperCase();
    if (!layoutNorm || !catalog.length) return [];

    const matched = catalog
      .filter((item) => {
        const candidates = [
          String(item?.layout || '').replace(/\//g, '').trim().toUpperCase(),
          String(item?.accessType || '').trim().toUpperCase(),
        ].filter(Boolean);
        return candidates.some((c) => c === layoutNorm || layoutNorm.includes(c) || c.includes(layoutNorm));
      })
      .map((item) => normalizeMongoId(item))
      .filter(Boolean);

    return [...new Set(matched)];
  };

  const resolveTableParentId = (route: Route): string | null => {
    const routeId = resolveRouteId(route);
    if (routeId && routeId in counterRouteIndex.parentByRouteId) {
      return counterRouteIndex.parentByRouteId[routeId];
    }

    const direct = resolveParentId(route);
    if (direct) return direct;

    const ancestors = (route as any)?.ancestors;
    if (Array.isArray(ancestors) && ancestors.length > 0) {
      const parentId = normalizeMongoId(ancestors[ancestors.length - 1]);
      if (parentId) return parentId;
    }

    const rootId = normalizeMongoId((route as any)?.root);
    if (rootId && (!Array.isArray(ancestors) || ancestors.length === 0)) {
      return rootId;
    }

    return resolveRouteParentIdFromDoc(route);
  };

  const findRouteByAnyId = (id: string | null | undefined): Route | undefined => {
    const normalized = String(id || '').trim();
    if (!normalized) return undefined;
    const fromRoutes = routes.find((route) => getRouteIdentitySet(route).has(normalized));
    if (fromRoutes) return fromRoutes;
    const counterPools = [
      ...counterJerarquiaSuites,
      ...counterJerarquiaModulos,
      ...counterJerarquiaFormularios,
    ];
    return counterPools.find((route) => getRouteIdentitySet(route).has(normalized));
  };

  const getTypeByCode = (code?: string | null): TipoNodoRuta | undefined =>
    nodeTypes.find((t) => String(t.codigo || '').toUpperCase() === String(code || '').toUpperCase());

  const getTypeById = (id?: string | null): TipoNodoRuta | undefined => {
    const normalized = String(id || '').trim();
    if (!normalized) return undefined;
    return nodeTypes.find((t) => {
      const typeId = resolveNodeTypeId(t);
      return typeId === normalized
        || String((t as any)?._id || '').trim() === normalized
        || String(t?.iud || '').trim() === normalized;
    });
  };

  const getTypeByName = (name?: string | null): TipoNodoRuta | undefined =>
    nodeTypes.find((t) => String(t.nombre || '').toUpperCase() === String(name || '').toUpperCase());

  const getTypeOrderByCode = (code?: string | null): number => {
    const found = getTypeByCode(code || '');
    return Number(found?.order ?? 0);
  };

  const suiteType = nodeTypes.find((t) => Number(t.order) === 1)
    || getTypeByName('SUITE')
    || getTypeByCode('SUITE');
  const moduloType = nodeTypes.find((t) => Number(t.order) === 2)
    || getTypeByName('MODULO')
    || getTypeByCode('MODULO');
  const formularioType = nodeTypes.find((t) => Number(t.order) === 3)
    || getTypeByName('FORMULARIO')
    || getTypeByCode('FORMULARIO');
  const subFormularioType = nodeTypes.find((t) => Number(t.order) === 4)
    || getTypeByName('SUBFORMULARIO')
    || getTypeByCode('SUBFORMULARIO');

  const selectedTypeDoc = getTypeById(String(formData.tipoNodoId || creationType || ''))
    || getTypeByCode(String(formData.tipoNodo || ''))
    || (editingRoute ? getTypeByCode(String(editingRoute.tipoNodo || '')) : undefined)
    || (editingRoute && String(editingRoute.component || '').trim() ? formularioType : undefined);
  const selectedTypeOrder = Number(selectedTypeDoc?.order ?? 0);
  const suiteOrder = Number(suiteType?.order ?? 1);

  const formularioOrder = Number(formularioType?.order ?? 3);
  const isModuloType = selectedTypeOrder === Number(moduloType?.order ?? 2);
  const isFormularioType = selectedTypeOrder === Number(formularioType?.order ?? 3);
  const isSubFormularioType = selectedTypeOrder === Number(subFormularioType?.order ?? 4);

  const needsCounterHierarchySelects = isModalOpen
    && (isModuloType || isFormularioType || isSubFormularioType);

  const activeSuiteIdForCounterModulos = isFormularioType
    ? selectedSuiteIdForForm
    : isSubFormularioType
      ? selectedSuiteIdForSubForm
      : '';

  useEffect(() => {
    if (!needsCounterHierarchySelects) {
      setCounterJerarquiaSuites([]);
      return;
    }
    void (async () => {
      try {
        const res = await getJerarquiaOpcionesFromCounter({ nivelOrder: 1 });
        if (res.success && Array.isArray(res.data)) {
          setCounterJerarquiaSuites(res.data);
        } else {
          setCounterJerarquiaSuites([]);
        }
      } catch {
        setCounterJerarquiaSuites([]);
      }
    })();
  }, [needsCounterHierarchySelects]);

  useEffect(() => {
    if (!isModalOpen || !(isFormularioType || isSubFormularioType) || !String(activeSuiteIdForCounterModulos || '').trim()) {
      setCounterJerarquiaModulos([]);
      return;
    }
    void (async () => {
      try {
        const res = await getJerarquiaOpcionesFromCounter({
          nivelOrder: 2,
          padreRutaSeguridadId: activeSuiteIdForCounterModulos,
        });
        if (res.success && Array.isArray(res.data)) {
          setCounterJerarquiaModulos(res.data);
        } else {
          setCounterJerarquiaModulos([]);
        }
      } catch {
        setCounterJerarquiaModulos([]);
      }
    })();
  }, [isModalOpen, isFormularioType, isSubFormularioType, activeSuiteIdForCounterModulos]);

  useEffect(() => {
    if (!isModalOpen || !isSubFormularioType || !String(selectedModuloIdForSubForm || '').trim()) {
      setCounterJerarquiaFormularios([]);
      return;
    }
    void (async () => {
      try {
        const res = await getJerarquiaOpcionesFromCounter({
          nivelOrder: 3,
          padreRutaSeguridadId: selectedModuloIdForSubForm,
          suiteRutaSeguridadId: selectedSuiteIdForSubForm || undefined,
        });
        if (res.success && Array.isArray(res.data)) {
          setCounterJerarquiaFormularios(res.data);
        } else {
          setCounterJerarquiaFormularios([]);
        }
      } catch {
        setCounterJerarquiaFormularios([]);
      }
    })();
  }, [isModalOpen, isSubFormularioType, selectedModuloIdForSubForm, selectedSuiteIdForSubForm]);

  const nextNodeTypeOrder = useMemo(
    () => nodeTypes.reduce((max, item) => Math.max(max, Number(item?.order ?? 0)), 0) + 1,
    [nodeTypes]
  );

  const nodeTypeCodePreview = normalizeNodeTypeCode(nodeTypeForm.codigo || nodeTypeForm.nombre);
  const nodeTypeCodeExists = nodeTypes.some(
    (item) =>
      String(item?.codigo || '').trim().toUpperCase() === nodeTypeCodePreview &&
      Number(item?.order ?? 0) === (editingNodeTypeId ? editingNodeTypeOrder : nextNodeTypeOrder)
  );
  const orderFourNodeTypes = useMemo(
    () => subFormCodeOptions.filter((t) => t.estado !== false && Number(t.order ?? 0) === 4),
    [subFormCodeOptions]
  );
  const nodeTypeRowsByFilteredCode = useMemo(
    () => [...nodeTypes].sort((a, b) => Number(a?.order ?? 0) - Number(b?.order ?? 0)),
    [nodeTypes]
  );
  const getNodeTypeHierarchyByCode = (item: TipoNodoRuta): string => {
    const currentOrder = Number(item?.order ?? 0);
    return nodeTypeRowsByFilteredCode
      .filter((row) => Number(row?.order ?? 0) <= currentOrder)
      .sort((a, b) => Number(a?.order ?? 0) - Number(b?.order ?? 0))
      .map((row) => String(row?.nombre || row?.codigo || '').trim())
      .filter(Boolean)
      .join(' > ');
  };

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

  /** Alineado a resolverTipoNodoPorRutaDoc (backend): recorre padre hasta la raíz. */
  const inferRouteTypeOrderFromDepth = (route: Route): number => {
    const routeId = resolveRouteId(route);
    const nivelCounter = routeId ? counterRouteIndex.nivelOrderByRouteId[routeId] : 0;
    if (nivelCounter > 0) return nivelCounter;

    let depth = 1;
    let current: Route | undefined = route;
    const visited = new Set<string>();
    while (current && depth < 20) {
      const parentId = resolveTableParentId(current);
      if (!parentId || visited.has(parentId)) break;
      visited.add(parentId);
      depth += 1;
      current = findRouteByAnyId(parentId);
    }
    const byDepth = nodeTypes.find((t) => Number(t.order) === depth);
    return Number(byDepth?.order ?? depth);
  };

  /** Profundidad jerárquica: 1=Suite, 2=Modulo, 3=Formulario, 4=SubFormulario. */
  const calcularProfundidadRuta = (route: Route): number => {
    const ancestors = (route as any)?.ancestors;
    if (Array.isArray(ancestors) && ancestors.length > 0) {
      return ancestors.length + 1;
    }
    return inferRouteTypeOrderFromDepth(route);
  };

  /**
   * Tipo efectivo alineado al backend: si tipoNodoId no coincide con la profundidad jerárquica,
   * prevalece el tipo inferido por ancestors/padreId.
   */
  const resolveEffectiveRouteTypeDoc = (route: Route): TipoNodoRuta | undefined => {
    const profundidad = calcularProfundidadRuta(route);
    const typeByDepth = nodeTypes.find((t) => Number(t.order ?? 0) === profundidad);

    const populatedTipo = (route as any)?.tipoNodoId;
    let typeByCatalog: TipoNodoRuta | undefined;

    if (typeof populatedTipo === 'object' && populatedTipo != null) {
      const id = normalizeMongoId(populatedTipo);
      typeByCatalog = id ? getTypeById(id) : undefined;
      if (!typeByCatalog) {
        const codigo = String(populatedTipo.codigo || '').trim();
        if (codigo) typeByCatalog = getTypeByCode(codigo);
      }
    } else {
      const id = normalizeMongoId(route?.tipoNodoId);
      if (id) typeByCatalog = getTypeById(id);
    }

    if (!typeByCatalog) {
      const legacyCodigo = String(route?.tipoNodo || '').trim();
      if (legacyCodigo) typeByCatalog = getTypeByCode(legacyCodigo) || getTypeByName(legacyCodigo);
    }

    if (typeByCatalog && typeByDepth) {
      const orderCatalogo = Number(typeByCatalog.order ?? 0);
      const orderProfundidad = Number(typeByDepth.order ?? 0);
      if (orderCatalogo !== orderProfundidad && profundidad > 1) {
        return typeByDepth;
      }
    }

    return typeByCatalog || typeByDepth;
  };

  const resolveTypeIdForRoute = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective) return resolveNodeTypeId(effective);

    const populatedTipo = (route as any)?.tipoNodoId;
    const routeTypeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (routeTypeId) return routeTypeId;

    const codigoFromPopulate = typeof populatedTipo === 'object'
      ? String(populatedTipo?.codigo || '').trim()
      : '';
    const tipoText = codigoFromPopulate || String(route?.tipoNodo || '').trim();
    if (tipoText) {
      const byCode = getTypeByCode(tipoText);
      if (byCode) return resolveNodeTypeId(byCode);
    }

    const orderFromPopulate = typeof populatedTipo === 'object'
      ? Number(populatedTipo?.order ?? 0)
      : 0;
    if (orderFromPopulate > 0) {
      const byOrder = nodeTypes.find((t) => Number(t.order) === orderFromPopulate);
      if (byOrder) return resolveNodeTypeId(byOrder);
    }

    if (String(route?.component || '').trim()) {
      return resolveNodeTypeId(formularioType || getTypeByCode('FORMULARIO') || subFormularioType);
    }

    return '';
  };

  const resolveTypeOrderForRoute = (route: Route, routeTypeId = ''): number => {
    const typeId = routeTypeId || resolveTypeIdForRoute(route);
    const byId = getTypeById(typeId);
    if (byId) return Number(byId.order ?? 0);
    const populatedTipo = (route as any)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo?.order != null) {
      return Number(populatedTipo.order);
    }
    return getTypeOrderByCode(String(route?.tipoNodo || ''));
  };

  const getRouteType = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective?.nombre) return String(effective.nombre);
    if (effective?.codigo) return String(effective.codigo);
    const populatedTipo = (route as any)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo?.nombre) return String(populatedTipo.nombre);
    if (typeof populatedTipo === 'object' && populatedTipo?.codigo) return String(populatedTipo.codigo);
    return String(route?.tipoNodo || '-');
  };

  const routeMatchesTypeFilter = (route: Route, filterValue: string): boolean => {
    const normalizedFilter = String(filterValue || '').trim();
    if (!normalizedFilter || normalizedFilter.toUpperCase() === 'ALL') return true;

    const filterTypeDoc = nodeTypes.find((type) => resolveNodeTypeId(type) === normalizedFilter)
      || nodeTypes.find((type) => {
        const label = String(type.nombre || type.codigo || '').trim().toUpperCase();
        return label === normalizedFilter.toUpperCase();
      });

    if (!filterTypeDoc) return false;

    const routeId = resolveRouteId(route);
    const filterTypeId = resolveNodeTypeId(filterTypeDoc);
    const expectedOrder = Number(filterTypeDoc.order ?? 0);

    const counterTipoId = routeId ? counterRouteIndex.tipoNodoIdByRouteId[routeId] : '';
    if (counterTipoId && filterTypeId && counterTipoId === filterTypeId) return true;

    const counterNivel = routeId ? counterRouteIndex.nivelOrderByRouteId[routeId] : 0;
    if (counterNivel > 0 && counterNivel === expectedOrder && counterTipoId && filterTypeId) {
      return counterTipoId === filterTypeId;
    }

    const routeTypeId = resolveTypeIdForRoute(route);
    if (routeTypeId && filterTypeId && routeTypeId === filterTypeId) return true;

    return routeMatchesNodeType(
      route,
      filterTypeDoc,
      String(filterTypeDoc.nombre || filterTypeDoc.codigo || '')
    );
  };

  const resolveRouteNodeTypeCodigo = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective?.codigo) return String(effective.codigo).trim().toUpperCase();

    const populatedTipo = (route as any)?.tipoNodoId;

    if (typeof populatedTipo === 'object' && populatedTipo != null) {
      const codigo = String(populatedTipo.codigo || '').trim().toUpperCase();
      if (codigo) return codigo;
    }

    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc?.codigo) return String(typeDoc.codigo).trim().toUpperCase();
      return '';
    }

    return String(route?.tipoNodo || '').trim().toUpperCase();
  };

  const resolveRouteNodeTypeOrder = (route: Route): number => {
    const populatedTipo = (route as any)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo != null && populatedTipo.order != null) {
      return Number(populatedTipo.order);
    }
    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc) return Number(typeDoc.order ?? 0);
    }
    return getTypeOrderByCode(String(route?.tipoNodo || ''));
  };

  /** Nombre del tipo (SUITE, MODULO, …) alineado al catálogo y profundidad jerárquica. */
  const resolveRouteNodeTypeNombre = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective?.nombre) return String(effective.nombre).trim().toUpperCase();
    if (effective?.codigo) return String(effective.codigo).trim().toUpperCase();

    const populatedTipo = (route as any)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo != null) {
      const nombre = String(populatedTipo.nombre || '').trim().toUpperCase();
      if (nombre) return nombre;
    }

    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc?.nombre) return String(typeDoc.nombre).trim().toUpperCase();
    }

    const legacy = String(route?.tipoNodo || '').trim().toUpperCase();
    if (legacy) {
      const byName = getTypeByName(legacy);
      if (byName?.nombre) return String(byName.nombre).trim().toUpperCase();
      const order = resolveRouteTypeOrderLikeBackend(route);
      const byOrder = nodeTypes.find((t) => Number(t.order ?? 0) === order);
      if (byOrder?.nombre) return String(byOrder.nombre).trim().toUpperCase();
      return legacy;
    }

    const order = resolveRouteTypeOrderLikeBackend(route);
    const byOrder = nodeTypes.find((t) => Number(t.order ?? 0) === order);
    return String(byOrder?.nombre || '').trim().toUpperCase();
  };

  const routeMatchesNodeType = (
    route: Route,
    typeDoc: TipoNodoRuta | undefined,
    fallbackNombre: string
  ): boolean => {
    if (!typeDoc) return false;
    const expectedOrder = Number(typeDoc.order ?? 0);
    const expectedNombre = String(typeDoc.nombre || fallbackNombre).trim().toUpperCase();
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective) {
      const effectiveNombre = String(effective.nombre || effective.codigo || '').trim().toUpperCase();
      return effectiveNombre === expectedNombre && Number(effective.order ?? 0) === expectedOrder;
    }
    const routeNombre = resolveRouteNodeTypeNombre(route);
    const routeOrder = resolveRouteTypeOrderLikeBackend(route);
    return routeNombre === expectedNombre && routeOrder === expectedOrder;
  };

  const isSuiteTypeRoute = (route: Route): boolean =>
    routeMatchesNodeType(route, suiteType, 'SUITE');

  const isFormularioTypeRoute = (route: Route): boolean =>
    routeMatchesNodeType(route, formularioType, 'FORMULARIO');

  const resolveRouteTypeOrderLikeBackend = (route: Route): number => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective) return Number(effective.order ?? 0);

    const populatedTipo = (route as any)?.tipoNodoId;
    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);

    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc) return Number(typeDoc.order ?? 0);
      if (typeof populatedTipo === 'object' && populatedTipo != null) {
        if (populatedTipo.order != null) return Number(populatedTipo.order);
        const populatedCodigo = String(populatedTipo.codigo || '').trim().toUpperCase();
        if (populatedCodigo) {
          const orderByPopulatedCode = getTypeOrderByCode(populatedCodigo);
          if (orderByPopulatedCode > 0) return orderByPopulatedCode;
        }
      }
      return inferRouteTypeOrderFromDepth(route);
    }

    const codigo = resolveRouteNodeTypeCodigo(route);
    if (codigo) {
      const orderByCode = getTypeOrderByCode(codigo);
      if (orderByCode > 0) return orderByCode;
    }
    return inferRouteTypeOrderFromDepth(route);
  };

  const isRootSuiteRoute = (route: Route): boolean => {
    if (!isSuiteTypeRoute(route)) return false;
    if (resolveParentId(route)) return false;
    const suiteOrderValue = Number(suiteType?.order ?? 1);
    return resolveRouteTypeOrderLikeBackend(route) === suiteOrderValue;
  };

  const inferSuiteIdFromPath = (path: string): string => {
    const norm = normalizePath(path);
    if (!norm) return '';
    const suiteOrderValue = Number(suiteType?.order ?? 1);
    const candidates = routes
      .filter((r) => isSuiteTypeRoute(r))
      .filter((r) => {
        const suitePath = normalizePath(r.path || '');
        return suitePath && suitePath !== '/' && norm.startsWith(`${suitePath}/`);
      })
      .sort((a, b) => normalizePath(b.path || '').length - normalizePath(a.path || '').length);
    return candidates[0] ? resolveRouteId(candidates[0]) : '';
  };

  const subFormParentOptions = useMemo(
    () => {
      if (!selectedModuloIdForSubForm) return [];
      const editingId = editingRoute ? resolveRouteId(editingRoute) : '';
      return counterJerarquiaFormularios.filter((route) => {
        if (editingId && resolveRouteId(route) === editingId) return false;
        return true;
      });
    },
    [counterJerarquiaFormularios, selectedModuloIdForSubForm, editingRoute]
  );

  const getRouteNameById = (id: string | null | undefined): string => {
    if (!id) return '-';
    const found = findRouteByAnyId(String(id));
    return found?.name || '-';
  };

  const getRouteHierarchyLabel = (route: Route): string => {
    const hierarchyNames: string[] = [];
    let current: Route | undefined = route;
    let safety = 0;

    while (current && safety < 10) {
      hierarchyNames.unshift(String(current.name || '').trim() || 'Sin nombre');
      const parentId = resolveParentId(current);
      if (!parentId) break;
      current = findRouteByAnyId(parentId);
      safety += 1;
    }

    return hierarchyNames.join(' > ');
  };

  const matchesRouteSearch = (route: Route, search: string): boolean => {
    const normalizedSearch = String(search || '').trim().toLowerCase();
    if (!normalizedSearch) return true;

    const searchableText = [
      getRouteHierarchyLabel(route),
      route.name,
      route.path,
      route.component,
      getComponentLabel(route.component),
      route.layout,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchableText.includes(normalizedSearch);
  };

  const getAccessTypeCodesByIds = (ids: string[] = [], catalog: AccessTypeOption[] = accessTypes): string[] => {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    return [...new Set(
      ids
        .map((id) => {
          const normalized = String(id || '').trim();
          const found = catalog.find((a) => normalizeMongoId(a) === normalized);
          return String(found?.accessType || '').trim().toUpperCase();
        })
        .filter(Boolean),
    )];
  };

  const getAccessTypeCodesFromRoute = (route: Route): string[] => {
    const raw = (route as any)?.accessType;
    if (Array.isArray(raw) && raw.length > 0) {
      const fromPopulated = raw
        .map((item: any) => {
          if (typeof item === 'string') {
            const found = accessTypes.find((a) => normalizeMongoId(a) === String(item).trim());
            return String(found?.accessType || item).trim().toUpperCase();
          }
          return String(item?.accessType || '').trim().toUpperCase();
        })
        .filter(Boolean);
      if (fromPopulated.length > 0) return [...new Set(fromPopulated)];
    }
    return getAccessTypeCodesByIds(resolveAccessTypeIds(route));
  };

  const isPublicAccessRoute = (route: Route): boolean =>
    getAccessTypeCodesFromRoute(route).includes('PUBLIC');

  const isPrivateAccessRoute = (route: Route): boolean =>
    getAccessTypeCodesFromRoute(route).includes('PRIVATE');

  const isHybridAccessRoute = (route: Route): boolean =>
    isPublicAccessRoute(route) && isPrivateAccessRoute(route);

  const resolveAccessTypeIdByCode = (code: string): string => {
    const expected = String(code || '').trim().toUpperCase();
    const found = accessTypes.find((item) =>
      String(item?.accessType || '').trim().toUpperCase() === expected
      && item?.estadoAcces !== false
    );
    return found ? normalizeMongoId(found) : '';
  };

  const resolveHybridAccessTypeIdsForRoute = (route: Route, requiredCode: 'PUBLIC' | 'PRIVATE'): string[] => {
    const currentIds = resolveAccessTypeIds(route).filter(Boolean);
    const currentCodes = getAccessTypeCodesByIds(currentIds);
    const nextIds = [...currentIds];
    if (!currentCodes.includes(requiredCode)) {
      const requiredId = resolveAccessTypeIdByCode(requiredCode);
      if (requiredId) nextIds.push(requiredId);
    }
    return [...new Set(nextIds)];
  };

  const isSubFormularioTypeRoute = (route: Route): boolean =>
    routeMatchesNodeType(route, subFormularioType, 'SUBFORMULARIO');

  const isVisibilityConfigurableRoute = (route: Route): boolean =>
    isFormularioTypeRoute(route) || isSubFormularioTypeRoute(route);

  const resolveCanManageBaja = (route: Route): boolean => {
    if (toolbarPolicy && toolbarPolicy.canDelete === false) return false;
    const raw = (route as any)?.puedeGestionarBaja;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }

    const action = String((route as any)?.accionBajaPermitida || '').trim().toUpperCase();
    if (action === 'ELIMINAR' || action === 'DESACTIVAR') return true;

    const actorTipo = String(routesActorTipo || '').trim().toUpperCase();
    if (actorTipo === 'SUPERADMIN' || actorTipo === 'GLOBAL') return true;
    return false;
  };

  const resolveCanEditRoute = (route: Route): boolean => {
    if (toolbarPolicy && toolbarPolicy.canEdit === false) return false;
    const raw = (route as any)?.puedeEditar;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }

    return String(routesActorTipo || '').trim().toUpperCase() !== 'CORPORATIVO';
  };

  const resolveCanToggleRouteStatus = (route: Route): boolean => {
    const raw = (route as any)?.puedeCambiarEstado;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }

    return String(routesActorTipo || '').trim().toUpperCase() !== 'CORPORATIVO';
  };

  const resolveCanTogglePublicStatus = (route: Route): boolean => {
    if (!resolveCanEditRoute(route)) return false;
    if (!isVisibilityConfigurableRoute(route)) return false;
    if (route.mostrarEnNavbarPublico === true) return true;
    if (!isPublicAccessRoute(route) && !resolveAccessTypeIdByCode('PUBLIC')) return false;
    return true;
  };

  const resolveCanTogglePrivateStatus = (route: Route): boolean => {
    if (!resolveCanEditRoute(route)) return false;
    if (!isVisibilityConfigurableRoute(route)) return false;
    if (route.mostrarEnSidebar === true) return true;
    if (!isPrivateAccessRoute(route) && !resolveAccessTypeIdByCode('PRIVATE')) return false;
    return true;
  };

  const routesScopeSummary = useMemo(() => {
    const actor = String(routesActorTipo || '').trim().toUpperCase();
    const source = String(routesSourceCollection || '').trim();
    if (actor === 'SUPERADMIN') {
      return 'Scope activo: tenantSuperAdmin. El datatable se renderiza desde rutasSeguridad.';
    }
    if (actor === 'GLOBAL') {
      return `Scope activo: tenantGlobal. El datatable se renderiza por herenciaGlobal${source ? ` (${source})` : ''}.`;
    }
    if (actor === 'CORPORATIVO') {
      return `Scope activo: tenantCorporativo. El datatable se renderiza por herenciaCorporativa${source ? ` (${source})` : ''}.`;
    }
    if (source) {
      return `Fuente de rutas actual: ${source}.`;
    }
    return '';
  }, [routesActorTipo, routesSourceCollection]);

  const filteredNodeTypeCodeOptions = useMemo(() => {
    if (!selectedPerfilCorporativoId) return catalogoCodigoOptions;
    return catalogoCodigoOptions.filter((item) => {
      if (item.source === 'catalogo') return true;
      return String(item.perfilCorporativoId || '') === String(selectedPerfilCorporativoId || '');
    });
  }, [catalogoCodigoOptions, selectedPerfilCorporativoId]);
  /** Suites desde countertiponodorutas (nivel 1). */
  const suiteOptionsFromCounter = useMemo(
    () => counterJerarquiaSuites,
    [counterJerarquiaSuites]
  );

  const filteredSuiteOptions = useMemo(
    () => suiteOptionsFromCounter.filter((route) =>
      matchesNodeOptionSearch(route, parentSelectSearch, getSuiteLabel(route))
    ),
    [suiteOptionsFromCounter, parentSelectSearch]
  );

  const filteredSubFormParentOptions = useMemo(
    () => subFormParentOptions.filter((route) => matchesRouteSearch(route, parentSelectSearch)),
    [subFormParentOptions, parentSelectSearch]
  );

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
  }, [routes, counterRouteIndex]);

  useEffect(() => {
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
  }, [tableTreeNodes]);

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
          (node as any).path,
          (node as any).component,
          getComponentLabel((node as any).component),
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
  }, [tableTreeNodes, expandedTableNodes, nameFilter, componentFilter, nodeTypeFilter, nodeTypes, counterRouteIndex]);

  const toggleTableNode = (id: string): void => {
    setExpandedTableNodes((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  useEffect(() => {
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
          (node as any).path,
          (node as any).component,
          getComponentLabel((node as any).component),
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
  }, [nameFilter, componentFilter, nodeTypeFilter, tableTreeNodes, nodeTypes, counterRouteIndex]);

  const {
    isUserModalOpen,
    setIsUserModalOpen,
    usuariosJerarquiaMeta,
    jerarquiaUsuariosRaw,
    usuariosLoading,
    usuarioSearch,
    setUsuarioSearch,
    editingUser,
    setEditingUser,
    userEditForm,
    setUserEditForm,
    userEditSaving,
    cargarUsuariosJerarquia,
    openUserModal,
    openEditUser,
    handleSaveUser,
  } = useGestionRutasUsuarios();

  const notifyRoutesUpdated = (): void => {
    // Crear/editar rutas hace que el servidor recalcule las rutas autorizadas: sin esta gracia el router
    // expulsaba al usuario al inicio si su pantalla actual aún no figuraba en la lista.
    iniciarGraciaRedireccion();
    invalidateSidebarCache();
    window.dispatchEvent(new CustomEvent('admin-routes-updated'));
  };

  const loadRoutes = async (): Promise<void> => {
    try {
      setLoading(true);
      const response = await getAllRoutes();
      if (response.success) {
        setRoutes(Array.isArray(response.data) ? response.data : []);
        setRoutesActorTipo(String(response.actorTipo || 'UNKNOWN'));
        setRoutesSourceCollection(String(response.sourceCollection || ''));
        setToolbarPolicy(response.toolbarPolicy ?? null);
        setToolbarDraft(null);
        await loadCounterRouteIndex();
      } else {
        toast.error('Error loading routes');
      }
    } catch (error) {
      console.error('Error loading routes:', error);
      setRoutesActorTipo('UNKNOWN');
      setRoutesSourceCollection('');
      setToolbarPolicy(null);
      setToolbarDraft(null);
      toast.error('Error loading routes');
    } finally {
      setLoading(false);
    }
  };

  const loadNodeTypes = async (): Promise<void> => {
    try {
      const response = await getTiposNodoRuta();
      if (response.success) {
        const items = Array.isArray(response.data) ? response.data : [];
        items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setNodeTypes(items);
      }
    } catch (error) {
      console.error('Error loading node types:', error);
    }
  };

  const loadSubFormCodeOptions = async (): Promise<void> => {
    try {
      const response = await getTiposNodoRutaOpciones(4);
      if (response.success) {
        setSubFormCodeOptions(Array.isArray(response.data) ? response.data : []);
      }
    } catch (error) {
      console.error('Error loading subform code options:', error);
      setSubFormCodeOptions([]);
    }
  };

  const loadAccessTypes = async (): Promise<void> => {
    try {
      const response = await getAccessTypes();
      if (response.success) {
        const items = Array.isArray(response.data) ? response.data : [];
        setAccessTypes(items);
        setFormData((prev) => ({
          ...prev,
          accessType: Array.isArray(prev.accessType)
            ? prev.accessType
            : (prev.accessType ? [String(prev.accessType)] : []),
        }));
      }
    } catch (error) {
      console.error('Error loading access types:', error);
    }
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
    } catch (error: any) {
      console.error('Error deleting route:', error);
      const fallbackMessage = accionSeleccionada === 'ELIMINAR' ? 'Error deleting route' : 'Error deactivating route';
      toast.error(error?.message || fallbackMessage);
    }
  };

  const handleToggleStatus = async (route: Route): Promise<void> => {
    try {
      await toggleRouteStatus(resolveRouteId(route), !route.estadoRuta);
      toast.success(`Route ${!route.estadoRuta ? 'enabled' : 'disabled'}`);
      notifyRoutesUpdated();
      await loadRoutes();
    } catch (error: any) {
      console.error('Error toggling route:', error);
      toast.error(error?.message || 'Error changing route status');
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
    } catch (error: any) {
      console.error('Error toggling public route status:', error);
      toast.error(error?.message || 'Error al cambiar estado publico');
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
    } catch (error: any) {
      console.error('Error toggling private route status:', error);
      toast.error(error?.message || 'Error al cambiar estado privado');
    }
  };

  const routeRowActionCatalog = buildRouteRowActionCatalog({
    onPreview: handlePreviewRoute,
    onEdit: (route) => { void openRouteModal(route); },
    onDelete: handleDeleteRoute,
  });

  const toolbarPresetOptions = useMemo(() => [
    {
      mode: 'all' as const,
      label: 'Todos los botones',
      ids: undefined,
    },
    {
      mode: 'consulta' as const,
      label: 'Solo consulta',
      ids: [
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.USUARIOS,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.VER_ARBOL,
      ],
    },
    {
      mode: 'parametrizacion' as const,
      label: 'Solo parametrización',
      ids: [
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.PARAM_TIPOS,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.PARAM_ACCESOS,
      ],
    },
    {
      mode: 'crear' as const,
      label: 'Solo crear nodos',
      ids: [
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVA_SUITE,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVO_MODULO,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVO_FORMULARIO,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVO_SUBFORMULARIO,
      ],
    },
  ], []);

  const formRowActionIds = useMemo((): ActionId[] => {
    const ids = Array.isArray(toolbarPolicy?.rowActionIds) ? toolbarPolicy.rowActionIds : [];
    return ids.map((id) => String(id || '').trim()).filter(Boolean) as ActionId[];
  }, [toolbarPolicy?.rowActionIds]);

  const canNavigateList = toolbarPolicy == null || toolbarPolicy.canList !== false;

  const tenantToolbarDraft = useMemo((): GestionRutasToolbarDraft => {
    const mode = String(toolbarPolicy?.mode || '').trim() as GestionRutasToolbarMode;
    const policyIds = Array.isArray(toolbarPolicy?.actionIds)
      ? toolbarPolicy.actionIds.map((id) => String(id || '').trim()).filter(Boolean) as ActionId[]
      : [];

    if (['all', 'consulta', 'parametrizacion', 'crear', 'sin-acceso'].includes(mode)) {
      return {
        mode: mode === 'sin-acceso' ? 'consulta' : mode,
        actionIds: policyIds.length > 0 ? policyIds : toolbarPresetOptions.find((item) => item.mode === mode)?.ids,
      };
    }

    const actor = String(routesActorTipo || '').trim().toUpperCase();
    const fallbackMode: GestionRutasToolbarMode = actor === 'SUPERADMIN'
      ? 'all'
      : (actor === 'GLOBAL' && toolbarPolicy?.canCreate)
        ? 'crear'
        : (actor === 'GLOBAL' && toolbarPolicy?.canManage)
          ? 'parametrizacion'
          : 'consulta';

    return {
      mode: fallbackMode,
      actionIds: toolbarPresetOptions.find((item) => item.mode === fallbackMode)?.ids,
    };
  }, [routesActorTipo, toolbarPolicy, toolbarPresetOptions]);

  const effectiveToolbarDraft = toolbarDraft ?? tenantToolbarDraft;
  const toolbarMode = effectiveToolbarDraft.mode;
  const toolbarParametrizedIds = effectiveToolbarDraft.actionIds;

  const {
    isAccessTypeModalOpen,
    setIsAccessTypeModalOpen,
    accessTypeSubmitting,
    editingAccessTypeId,
    accessTypeForm,
    setAccessTypeForm,
    resetAccessTypeForm,
    handleOpenAccessTypeModal,
    handleSubmitAccessType,
    handleEditAccessType,
    handleDeactivateAccessType,
  } = useGestionRutasTiposAcceso({ loadAccessTypes });

  // ── SubFormulario modal (independiente) ──────────────────────────────────────

  const {
    subFormParentSearch,
    setSubFormParentSearch,
    isSubFormModalOpen,
    subFormSubmitting,
    subFormData,
    setSubFormData,
    closeSubFormModal,
    handleSubmitSubForm,
  } = useGestionRutasSubFormulario({
    routes,
    subFormParentOptions,
    orderFourNodeTypes,
    getTypeById,
    notifyRoutesUpdated,
    loadRoutes,
  });

  const gestionRutasToolbarCatalog = useMemo(
    () =>
      buildGestionRutasToolbarCatalog({
        onRefrescar: () => void handleSincronizarCounterJerarquia(),
        onUsuarios: () => void openUserModal(),
        onVerArbol: () => setIsTreeModalOpen(true),
        onParamTipos: () => setIsNodeTypeModalOpen(true),
        onParamAccesos: handleOpenAccessTypeModal,
        onNuevaSuite: () => openRouteModal(undefined, resolveNodeTypeId(suiteType) || ''),
        onNuevoModulo: () => openRouteModal(undefined, resolveNodeTypeId(moduloType) || ''),
        onNuevoFormulario: () => openRouteModal(undefined, resolveNodeTypeId(formularioType) || ''),
        onNuevoSubFormulario: () => openRouteModal(undefined, resolveNodeTypeId(subFormularioType) || ''),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handlers de pantalla
    [suiteType, moduloType, formularioType, subFormularioType],
  );

  return {
    resolveRouteId,
    resolveNodeTypeId,
    resolveTableParentId,
    normalizePath,
    normalizeNodeTypeCode,
    nextNodeTypeOrder,
    nodeTypeCodePreview,
    nodeTypeCodeExists,
    orderFourNodeTypes,
    nodeTypeRowsByFilteredCode,
    getNodeTypeHierarchyByCode,
    getRouteType,
    subFormParentOptions,
    getRouteNameById,
    getRouteHierarchyLabel,
    getAccessTypeCodesFromRoute,
    isPublicAccessRoute,
    isPrivateAccessRoute,
    isHybridAccessRoute,
    isVisibilityConfigurableRoute,
    resolveCanManageBaja,
    resolveCanEditRoute,
    resolveCanToggleRouteStatus,
    resolveCanTogglePublicStatus,
    resolveCanTogglePrivateStatus,
    routesScopeSummary,
    filteredNodeTypeCodeOptions,
    filteredSubFormParentOptions,
    treeNodes,
    tableRows,
    toggleTableNode,
    loadRoutes,
    closeRouteModal,
    handleToggleStatus,
    handleTogglePublicStatus,
    handleTogglePrivateStatus,
    routeRowActionCatalog,
    toolbarPresetOptions,
    formRowActionIds,
    canNavigateList,
    tenantToolbarDraft,
    effectiveToolbarDraft,
    toolbarParametrizedIds,
    resetNodeTypeForm,
    startEditNodeType,
    handleCreateNodeType,
    handleDeactivateNodeType,
    confirmDeleteNodeType,
    confirmDeleteCatalogoCodigo,
    handleMigrarTipoNodoRutas,
    resetAccessTypeForm,
    handleSubmitAccessType,
    handleEditAccessType,
    handleDeactivateAccessType,
    openNodeTypeCodeModal,
    saveNodeTypeCode,
    applyNodeTypeCode,
    closeSubFormModal,
    handleSubmitSubForm,
    gestionRutasToolbarCatalog,
    routes,
    nodeTypes,
    accessTypes,
    loading,
    setToolbarDraft,
    isModalOpen,
    isTreeModalOpen,
    setIsTreeModalOpen,
    isNodeTypeModalOpen,
    setIsNodeTypeModalOpen,
    isNodeTypeCodeModalOpen,
    setIsNodeTypeCodeModalOpen,
    isAccessTypeModalOpen,
    setIsAccessTypeModalOpen,
    editingRoute,
    nodeTypeSubmitting,
    savingNodeTypeCode,
    accessTypeSubmitting,
    editingAccessTypeId,
    creationType,
    expandedTableNodes,
    nameFilter,
    setNameFilter,
    componentFilter,
    setComponentFilter,
    nodeTypeFilter,
    setNodeTypeFilter,
    subFormParentSearch,
    setSubFormParentSearch,
    syncingCounterJerarquia,
    isSubFormModalOpen,
    subFormSubmitting,
    nodeTypeToDelete,
    setNodeTypeToDelete,
    catalogoCodigoToDelete,
    setCatalogoCodigoToDelete,
    deletingCatalogoCodigo,
    migratingNodeTypes,
    migracionResult,
    setMigracionResult,
    subFormData,
    setSubFormData,
    nodeTypeForm,
    setNodeTypeForm,
    nodeTypeCodeTouched,
    nodeTypeCodeDraft,
    setNodeTypeCodeDraft,
    savedNodeTypeCode,
    setSavedNodeTypeCode,
    editingNodeTypeId,
    editingNodeTypeOrder,
    setEditingNodeTypeOrder,
    perfilesCorporativos,
    loadingPerfilesCorporativos,
    selectedPerfilCorporativoId,
    setSelectedPerfilCorporativoId,
    catalogoCodigoOptions,
    loadingCatalogoCodigo,
    accessTypeForm,
    setAccessTypeForm,
    isUserModalOpen,
    setIsUserModalOpen,
    usuariosJerarquiaMeta,
    jerarquiaUsuariosRaw,
    usuariosLoading,
    usuarioSearch,
    setUsuarioSearch,
    editingUser,
    setEditingUser,
    userEditForm,
    setUserEditForm,
    userEditSaving,
    cargarUsuariosJerarquia,
    openEditUser,
    handleSaveUser,
  };
}

/** Forma del estado y acciones que devuelve `useGestionRutas` (la usan los componentes de sección). */
export type GestionRutasEstado = ReturnType<typeof useGestionRutas>;
