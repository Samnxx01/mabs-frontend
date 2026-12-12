import { useGestionRutasTiposNodo } from './useGestionRutasTiposNodo';
import { useGestionRutasContadorJerarquia } from './useGestionRutasContadorJerarquia';
import { useGestionRutasSubFormulario } from './useGestionRutasSubFormulario';
import { useGestionRutasTiposAcceso } from './useGestionRutasTiposAcceso';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveRouteId, resolveNodeTypeId, normalizePath, normalizeNodeTypeCode, handlePreviewRoute } from './gestionRutasResolvers';
import { persistHybridSpaPath } from '@/app/services/api';
import { useGestionRutasUsuarios } from './useGestionRutasUsuarios';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { buildGestionRutasToolbarCatalog, buildRouteRowActionCatalog } from '@/app/presentation/actions';
import { crearJerarquiaRuta } from './gestionRutas/jerarquiaRuta';
import { crearPermisosRuta } from './gestionRutas/permisosRuta';
import { crearTiposRuta } from './gestionRutas/tiposRuta';
import { useAccionesRuta } from './gestionRutas/useAccionesRuta';
import { useBorradorToolbarRutas } from './gestionRutas/useBorradorToolbarRutas';
import { useCatalogosRutas } from './gestionRutas/useCatalogosRutas';
import { useDerivadosTiposNodo } from './gestionRutas/useDerivadosTiposNodo';
import { useEstadoFormularioRuta } from './gestionRutas/useEstadoFormularioRuta';
import { useJerarquiaModalRuta } from './gestionRutas/useJerarquiaModalRuta';
import { useModalRuta } from './gestionRutas/useModalRuta';
import { useTablaRutas } from './gestionRutas/useTablaRutas';

/**
 * Estado, efectos y acciones de la pantalla Gestión de Rutas (catálogos, árbol, tabla, modales de ruta,
 * tipos de nodo, tipos de acceso, subformularios y toolbar). Las llamadas HTTP van por `routesService`
 * y los demás servicios; el componente solo pinta.
 */
export function useGestionRutas() {
  const formulario = useEstadoFormularioRuta();
  const { isModalOpen, editingRoute, creationType, selectedSuiteIdForForm, selectedSuiteIdForSubForm, selectedModuloIdForSubForm, setFormData } = formulario;

  const {
    routes, nodeTypes, subFormCodeOptions, accessTypes, loading, toolbarPolicy, toolbarDraft, setToolbarDraft,
    routesActorTipo, routesScopeSummary, loadRoutes, loadNodeTypes, loadSubFormCodeOptions, loadAccessTypes,
  } = useCatalogosRutas({ loadCounterRouteIndex: () => loadCounterRouteIndex(), setFormData });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- carga de catálogos una sola vez al montar (más el evento de sesión); los loaders se recrean en cada render
  }, []);

  const { resolveTableParentId, findRouteByAnyId, getRouteNameById, getRouteHierarchyLabel, matchesRouteSearch } = crearJerarquiaRuta({
    routes, counterRouteIndex, counterJerarquiaSuites, counterJerarquiaModulos, counterJerarquiaFormularios,
  });

  const tipos = crearTiposRuta({ nodeTypes, counterRouteIndex, resolveTableParentId, findRouteByAnyId });
  const {
    getTypeById, suiteType, moduloType, formularioType, subFormularioType,
    resolveTypeIdForRoute, getRouteType, routeMatchesTypeFilter, isVisibilityConfigurableRoute,
  } = tipos;

  const {
    resolveAccessTypeIds, getAccessTypeCodesByIds, getAccessTypeCodesFromRoute, isPublicAccessRoute, isPrivateAccessRoute,
    isHybridAccessRoute, resolveHybridAccessTypeIdsForRoute, resolveCanManageBaja, resolveCanEditRoute,
    resolveCanToggleRouteStatus, resolveCanTogglePublicStatus, resolveCanTogglePrivateStatus,
  } = crearPermisosRuta({ accessTypes, routesActorTipo, toolbarPolicy, isVisibilityConfigurableRoute });

  const { subFormParentOptions, filteredSubFormParentOptions } = useJerarquiaModalRuta({
    formulario,
    tipos,
    jerarquiaContadores: {
      setCounterJerarquiaSuites, setCounterJerarquiaModulos, counterJerarquiaFormularios, setCounterJerarquiaFormularios,
    },
    matchesRouteSearch,
  });

  const {
    nextNodeTypeOrder, nodeTypeCodePreview, nodeTypeCodeExists, orderFourNodeTypes, nodeTypeRowsByFilteredCode,
    getNodeTypeHierarchyByCode, filteredNodeTypeCodeOptions,
  } = useDerivadosTiposNodo({
    nodeTypes, subFormCodeOptions, nodeTypeForm, editingNodeTypeId, editingNodeTypeOrder,
    catalogoCodigoOptions, selectedPerfilCorporativoId,
  });

  const {
    treeNodes, tableRows, toggleTableNode, expandedTableNodes, nameFilter, setNameFilter,
    componentFilter, setComponentFilter, nodeTypeFilter, setNodeTypeFilter,
  } = useTablaRutas({ routes, nodeTypes, counterRouteIndex, resolveTableParentId, routeMatchesTypeFilter });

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

  const {
    notifyRoutesUpdated, handleDeleteRoute, handleToggleStatus, handleTogglePublicStatus, handleTogglePrivateStatus,
  } = useAccionesRuta({
    routesActorTipo, loadRoutes, resolveAccessTypeIds, getAccessTypeCodesByIds, resolveHybridAccessTypeIdsForRoute,
  });

  // Aviso recibido con el formulario abierto: la recarga espera a que se cierre.
  const recargaPendienteRef = useRef(false);

  /** Repite en silencio las consultas que alimentan la tabla y los selects. */
  const recargarEnVivo = (): void => {
    void Promise.all([
      loadRoutes({ silencioso: true }),
      loadNodeTypes(),
      loadSubFormCodeOptions(),
      loadAccessTypes(),
    ]);
  };

  // Rutas cambiadas en otra sesión. Con el formulario abierto no se recarga, porque al cambiar las listas
  // se vuelve a volcar la ruta guardada sobre lo que el usuario está editando.
  useGobernanzaRealtime(() => {
    if (isModalOpen) {
      recargaPendienteRef.current = true;
      return;
    }
    recargarEnVivo();
  });

  useEffect(() => {
    if (isModalOpen || !recargaPendienteRef.current) return;
    recargaPendienteRef.current = false;
    recargarEnVivo();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo debe reaccionar al cierre del modal; recargarEnVivo se recrea en cada render
  }, [isModalOpen]);

  const { openRouteModal, closeRouteModal } = useModalRuta({
    formulario, tipos, routes, nodeTypes, accessTypes, counterJerarquiaSuites, counterJerarquiaModulos,
    resolveTableParentId, findRouteByAnyId, resolveAccessTypeIds, getAccessTypeCodesFromRoute,
  });

  const routeRowActionCatalog = buildRouteRowActionCatalog({
    onPreview: handlePreviewRoute,
    onEdit: (route) => { void openRouteModal(route); },
    onDelete: handleDeleteRoute,
  });

  const {
    toolbarPresetOptions, formRowActionIds, canNavigateList, tenantToolbarDraft, effectiveToolbarDraft, toolbarParametrizedIds,
  } = useBorradorToolbarRutas({ toolbarPolicy, toolbarDraft, routesActorTipo });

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
