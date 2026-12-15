import type React from 'react';
import type { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import type { crearManejadoresFormulario } from '@/app/hooks/gobernanza/formulario/crearManejadoresFormulario';

export type CamposGobernanza = Pick<ReturnType<typeof useParametrosGobernanzaCtx>,
  'catalogItems' |
  'catalogItemsLoaded' |
  'catalogSeedRunning' |
  'contextos' |
  'herenciaAsociadaDataByEndpoint' |
  'herenciaAsociadaOptionsByEndpoint' |
  'herenciasExistentesPorTG' |
  'herenciasPorUsuario' |
  'herenciasUsuario' |
  'jerarquiaSaCounters' |
  'loadingData' |
  'loadingHerenciasPorUsuario' |
  'loadingUsuarios' |
  'politicasRuntimeCatalog' |
  'ruleCatalog' |
  'rutasJerarquia' |
  'saFilterByEndpoint' |
  'suiteSelByEndpoint' |
  'syncInfoByEndpoint' |
  'tenantActualizarPrefillLoading' |
  'tenantCorpErrorByEndpoint' |
  'tenantCorpLoadingByEndpoint' |
  'tenantFilterByEndpoint' |
  'tenantGlobalActor' |
  'tenantGlobalSelects' |
  'tenantGlobales' |
  'tenantSuperAdminsJerarquiaCounters' |
  'usuariosDestinoSel' |
  'usuariosDisponibles' |
  'PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS' |
  'ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA' |
  'TENANT_SUPERADMIN_SCOPE_PREFIX' |
  'saJerarquiaConCorporativo' |
  'tenantActualizarLoadedIdRef' |
  'tenantActualizarLabelsRef' |
  'tenantUpdateTargets' |
  'dominioPorSaMap' |
  'setDeltaByEndpoint' |
  'setHerenciaAsociadaDataByEndpoint' |
  'setHerenciaAsociadaOptionsByEndpoint' |
  'setReglasPoliticasRuntimeSel' |
  'setSaFilterByEndpoint' |
  'setSuiteSelByEndpoint' |
  'setSyncInfoByEndpoint' |
  'setTenantFilterByEndpoint' |
  'setUsuariosDestinoSel' |
  'setVistasDesactivarSeleccion' |
  'setCatalogSelectionFor' |
  'setDiosReglaTenantsSelFor' |
  'setDiosReglaUsuariosPorTenantFor' |
  'setFieldValue' |
  'setPermisos' |
  'getDiosReglaTenantsSel' |
  'getDiosReglaUsuariosPorTenantSel' |
  'getFieldValue' |
  'getHeredaOptionsPermitidasPorTenantGlobal' |
  'getHerenciaGlobalOpcionesParaTG' |
  'getHerenciasUsuariosSeleccionadosParaPermUsuario' |
  'getPermisosCatalog' |
  'getReglasPoliticasRuntimeSel' |
  'getReglasFiltradasPorTenant' |
  'getTenantCorporativoOptions' |
  'getTenantGlobalOptions' |
  'getTenantGlobalOptionsForPermUsuario' |
  'getTenantGlobalesOpcionesPorSaActualizar' |
  'getCorporativoByHerencia' |
  'getCorporativosDelTG' |
  'resolveSaJerarquiaMetasVisibles' |
  'fetchHerenciasAsociadasByTenantGlobal' |
  'fetchHerenciasConReglasParaTenant' |
  'fetchTenantCorporativosByGlobal' |
  'renderHerenciaAsociadaDetalle' |
  'renderHerenciaSelectionBuilder' |
  'renderPermisosBuilder' |
  'buildDiosReglaSaMetasMap' |
  'cargarUsuariosParaEndpoint' |
  'cargarHerenciasPorUsuario' |
  'actualizarReglasGlobalesSoloLectura' |
  'consultaReglasGlobalesRamaCorporativo' |
  'diosReglaAlcanceFormularioEditable' |
  'endpointDisponibleParaScope' |
  'findReglaJerarquiaPorSa' |
  'handleCatalogSeedDefaults' |
  'limpiarActualizarReglasAlCambiarSa' |
  'permiteReglaDiosEnActualizarReglasGlobales' |
  'politicaRuntimeId' |
  'politicaRuntimeLabel' |
  'refreshReglasCatalogoPorSaActualizar' |
  'reglaSinTenantGlobalMaterializado' |
  'resolveDominioTenatPorSa' |
  'resolveSaIdCanonicoParaReglas' |
  'seleccionarReglaJerarquiaPorSaActualizar' |
  'seleccionarReglaParametrizadaPorTenantActualizar' |
  'sincronizarContextoTenantGlobalPermUsuario' |
  'toggleReglaPoliticaRuntime' |
  'applyHerenciaAsociadaSelection' |
  'applyPermAdminTenantGlobalSelection' |
  'applyRuleToForm' |
  'applySuiteCatalogSelection' |
  'aplicarUsuariosDesdeJerarquiaRef' |
  'actorEsTenantCorporativoScope' |
  'actorEsTenantGlobalScope' |
  'actorEsTenantSuperAdmin'
> & {
  endpoint: EndpointSpec;
  opts?: { omitGenericFields?: boolean };
  filtroRutasDios: string;
  setFiltroRutasDios: React.Dispatch<React.SetStateAction<string>>;
  manejadores: ReturnType<typeof crearManejadoresFormulario>;
};
