import { ImportarRutasJson } from './components/gestion-rutas/ImportarRutasJson';
import EditarRutaModal, { CrearRutaModal } from './components/EditarRutaModal';
import React from 'react';

import { useGestionRutas } from './hooks/useGestionRutas';
import { GestionRutasPanel } from './components/gestion-rutas/GestionRutasPanel';
import { ArbolRutasDialog } from './components/gestion-rutas/ArbolRutasDialog';
import { TiposAccesoDialog } from './components/gestion-rutas/TiposAccesoDialog';
import { SubFormularioDialog } from './components/gestion-rutas/SubFormularioDialog';
import { TiposNodoDialog } from './components/gestion-rutas/TiposNodoDialog';
import { MigracionTiposNodoDialog } from './components/gestion-rutas/MigracionTiposNodoDialog';
import { CodigoTipoNodoDialog } from './components/gestion-rutas/CodigoTipoNodoDialog';
import { UsuariosJerarquiaDialog } from './components/gestion-rutas/UsuariosJerarquiaDialog';
import { CatalogoCodigoAlert } from './components/gestion-rutas/CatalogoCodigoAlert';
import { TipoNodoAlert } from './components/gestion-rutas/TipoNodoAlert';

export default function GestionRutas(): React.ReactElement {
  const {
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
  } = useGestionRutas();

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-end"><ImportarRutasJson onImported={() => { void loadRoutes(); }} /></div>
      <GestionRutasPanel resolveRouteId={resolveRouteId} resolveNodeTypeId={resolveNodeTypeId} resolveTableParentId={resolveTableParentId} getRouteType={getRouteType} getRouteNameById={getRouteNameById} getAccessTypeCodesFromRoute={getAccessTypeCodesFromRoute} isPublicAccessRoute={isPublicAccessRoute} isPrivateAccessRoute={isPrivateAccessRoute} isHybridAccessRoute={isHybridAccessRoute} isVisibilityConfigurableRoute={isVisibilityConfigurableRoute} resolveCanManageBaja={resolveCanManageBaja} resolveCanEditRoute={resolveCanEditRoute} resolveCanToggleRouteStatus={resolveCanToggleRouteStatus} resolveCanTogglePublicStatus={resolveCanTogglePublicStatus} resolveCanTogglePrivateStatus={resolveCanTogglePrivateStatus} routesScopeSummary={routesScopeSummary} tableRows={tableRows} toggleTableNode={toggleTableNode} handleToggleStatus={handleToggleStatus} handleTogglePublicStatus={handleTogglePublicStatus} handleTogglePrivateStatus={handleTogglePrivateStatus} routeRowActionCatalog={routeRowActionCatalog} toolbarPresetOptions={toolbarPresetOptions} formRowActionIds={formRowActionIds} canNavigateList={canNavigateList} tenantToolbarDraft={tenantToolbarDraft} effectiveToolbarDraft={effectiveToolbarDraft} toolbarParametrizedIds={toolbarParametrizedIds} gestionRutasToolbarCatalog={gestionRutasToolbarCatalog} routes={routes} nodeTypes={nodeTypes} loading={loading} setToolbarDraft={setToolbarDraft} expandedTableNodes={expandedTableNodes} nameFilter={nameFilter} setNameFilter={setNameFilter} componentFilter={componentFilter} setComponentFilter={setComponentFilter} nodeTypeFilter={nodeTypeFilter} setNodeTypeFilter={setNodeTypeFilter} syncingCounterJerarquia={syncingCounterJerarquia} />

      {isModalOpen && editingRoute && <EditarRutaModal ruta={editingRoute} rutas={routes} onClose={closeRouteModal} onUpdated={() => { closeRouteModal(); void loadRoutes(); }} />}
      {isModalOpen && !editingRoute && <CrearRutaModal rutas={routes} tipoNodoId={String(creationType || '')} onClose={closeRouteModal} onCreated={() => { closeRouteModal(); void loadRoutes(); }} />}

      <ArbolRutasDialog getRouteType={getRouteType} treeNodes={treeNodes} isTreeModalOpen={isTreeModalOpen} setIsTreeModalOpen={setIsTreeModalOpen} />

      <TiposAccesoDialog resetAccessTypeForm={resetAccessTypeForm} handleSubmitAccessType={handleSubmitAccessType} handleEditAccessType={handleEditAccessType} handleDeactivateAccessType={handleDeactivateAccessType} accessTypes={accessTypes} isAccessTypeModalOpen={isAccessTypeModalOpen} setIsAccessTypeModalOpen={setIsAccessTypeModalOpen} accessTypeSubmitting={accessTypeSubmitting} editingAccessTypeId={editingAccessTypeId} accessTypeForm={accessTypeForm} setAccessTypeForm={setAccessTypeForm} />

      {/* ── Modal independiente: Nuevo SubFormulario ─────────────────────────── */}
      <SubFormularioDialog resolveRouteId={resolveRouteId} resolveNodeTypeId={resolveNodeTypeId} normalizePath={normalizePath} orderFourNodeTypes={orderFourNodeTypes} subFormParentOptions={subFormParentOptions} getRouteHierarchyLabel={getRouteHierarchyLabel} filteredSubFormParentOptions={filteredSubFormParentOptions} closeSubFormModal={closeSubFormModal} handleSubmitSubForm={handleSubmitSubForm} routes={routes} accessTypes={accessTypes} subFormParentSearch={subFormParentSearch} setSubFormParentSearch={setSubFormParentSearch} isSubFormModalOpen={isSubFormModalOpen} subFormSubmitting={subFormSubmitting} subFormData={subFormData} setSubFormData={setSubFormData} />

      <TiposNodoDialog resolveNodeTypeId={resolveNodeTypeId} normalizeNodeTypeCode={normalizeNodeTypeCode} nextNodeTypeOrder={nextNodeTypeOrder} nodeTypeCodePreview={nodeTypeCodePreview} nodeTypeCodeExists={nodeTypeCodeExists} nodeTypeRowsByFilteredCode={nodeTypeRowsByFilteredCode} getNodeTypeHierarchyByCode={getNodeTypeHierarchyByCode} resetNodeTypeForm={resetNodeTypeForm} startEditNodeType={startEditNodeType} handleCreateNodeType={handleCreateNodeType} handleDeactivateNodeType={handleDeactivateNodeType} handleMigrarTipoNodoRutas={handleMigrarTipoNodoRutas} openNodeTypeCodeModal={openNodeTypeCodeModal} isNodeTypeModalOpen={isNodeTypeModalOpen} setIsNodeTypeModalOpen={setIsNodeTypeModalOpen} nodeTypeSubmitting={nodeTypeSubmitting} migratingNodeTypes={migratingNodeTypes} nodeTypeForm={nodeTypeForm} setNodeTypeForm={setNodeTypeForm} nodeTypeCodeTouched={nodeTypeCodeTouched} editingNodeTypeId={editingNodeTypeId} editingNodeTypeOrder={editingNodeTypeOrder} setEditingNodeTypeOrder={setEditingNodeTypeOrder} />

      {/* Dialog resultado migración tipos de nodo */}
      <MigracionTiposNodoDialog migracionResult={migracionResult} setMigracionResult={setMigracionResult} />

      <CodigoTipoNodoDialog normalizeNodeTypeCode={normalizeNodeTypeCode} filteredNodeTypeCodeOptions={filteredNodeTypeCodeOptions} saveNodeTypeCode={saveNodeTypeCode} applyNodeTypeCode={applyNodeTypeCode} isNodeTypeCodeModalOpen={isNodeTypeCodeModalOpen} setIsNodeTypeCodeModalOpen={setIsNodeTypeCodeModalOpen} savingNodeTypeCode={savingNodeTypeCode} setCatalogoCodigoToDelete={setCatalogoCodigoToDelete} deletingCatalogoCodigo={deletingCatalogoCodigo} nodeTypeCodeDraft={nodeTypeCodeDraft} setNodeTypeCodeDraft={setNodeTypeCodeDraft} savedNodeTypeCode={savedNodeTypeCode} setSavedNodeTypeCode={setSavedNodeTypeCode} perfilesCorporativos={perfilesCorporativos} loadingPerfilesCorporativos={loadingPerfilesCorporativos} selectedPerfilCorporativoId={selectedPerfilCorporativoId} setSelectedPerfilCorporativoId={setSelectedPerfilCorporativoId} catalogoCodigoOptions={catalogoCodigoOptions} loadingCatalogoCodigo={loadingCatalogoCodigo} />

      {/* ── Modal Editar Usuario ─────────────────────────────────── */}
      <UsuariosJerarquiaDialog isUserModalOpen={isUserModalOpen} setIsUserModalOpen={setIsUserModalOpen} usuariosJerarquiaMeta={usuariosJerarquiaMeta} jerarquiaUsuariosRaw={jerarquiaUsuariosRaw} usuariosLoading={usuariosLoading} usuarioSearch={usuarioSearch} setUsuarioSearch={setUsuarioSearch} editingUser={editingUser} setEditingUser={setEditingUser} userEditForm={userEditForm} setUserEditForm={setUserEditForm} userEditSaving={userEditSaving} cargarUsuariosJerarquia={cargarUsuariosJerarquia} openEditUser={openEditUser} handleSaveUser={handleSaveUser} />
      <CatalogoCodigoAlert confirmDeleteCatalogoCodigo={confirmDeleteCatalogoCodigo} catalogoCodigoToDelete={catalogoCodigoToDelete} setCatalogoCodigoToDelete={setCatalogoCodigoToDelete} />
      <TipoNodoAlert confirmDeleteNodeType={confirmDeleteNodeType} nodeTypeToDelete={nodeTypeToDelete} setNodeTypeToDelete={setNodeTypeToDelete} />
    </div>
  );
}
