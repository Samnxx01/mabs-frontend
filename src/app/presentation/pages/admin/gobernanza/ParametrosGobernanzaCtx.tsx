import React, { createContext, useContext } from 'react';
import type { useParametrosGobernanza } from '@/app/hooks/useParametrosGobernanza';
import type { ActorTenantGlobal, CatalogoReglas, DeltaReglaGobernanza, HerenciaGobernanza, HerenciasAsociadasPorId, InfoSincronizacionHerencia } from '@/app/services/gobernanza/support/gobernanzaTiposCompartidos';
import type { DominioPorSaMap } from '@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog';
import type { SaJerarquiaCounterIndice } from '@/app/services/gobernanza/support/saJerarquiaCounterFilter';
import type { PoliticaRuntime } from '@/app/services/politicasRuntimeService';
import type {
  EndpointSpec,
} from './parametrosGobernanzaTypes';
import type {
  Accion,
  TenantGlobal,
  ReglaOption,
  ContextOption,
  HeredaGlobalOption,
  NodoRuta,
  TenantCorporativoOption,
  GenericSelectOption,
  VistaItem,
  SaJerarquiaMeta,
} from './parametrosGobernanzaPureHelpers';
import type { DiosRecursoRow, DiosRecursoSuiteJerarquia } from './diosReglaRecursosJerarquia';

/** Estado y acciones del hook principal: de aquí salen los tipos de las funciones del contexto. */
type Estado = ReturnType<typeof useParametrosGobernanza>;

export interface ParametrosGobernanzaCtxType {
  // State vars
  acciones: Accion[];
  catalogItems: Estado['catalogItems'];
  catalogItemsLoaded: boolean;
  catalogSeedRunning: boolean;
  contextos: ContextOption[];
  deltaByEndpoint: Record<string, DeltaReglaGobernanza>;
  diosRecursosByFormId: Record<string, DiosRecursoRow>;
  diosRecursosJerarquiaFlat: DiosRecursoRow[];
  diosRecursosJerarquiaLoading: boolean;
  diosRecursosJerarquiaTree: DiosRecursoSuiteJerarquia[];
  diosReglaAccionesSeleccion: Record<string, string[]>;
  diosReglaRecursosSeleccion: Record<string, string[]>;
  herenciaAsociadaDataByEndpoint: Record<string, HerenciasAsociadasPorId>;
  herenciaAsociadaOptionsByEndpoint: Record<string, GenericSelectOption[]>;
  herenciasExistentesPorTG: Record<string, HerenciaGobernanza[]>;
  herenciasPorUsuario: Record<string, HerenciaGobernanza[]>;
  herenciasUsuario: HerenciaGobernanza[];
  jerarquiaSaCounters: SaJerarquiaCounterIndice[];
  loadingData: boolean;
  loadingDeltaByEndpoint: Record<string, boolean>;
  loadingHerenciasPorUsuario: Record<string, boolean>;
  loadingUsuarios: Record<string, boolean>;
  politicasRuntimeCatalog: PoliticaRuntime[];
  reglas: ReglaOption[];
  ruleCatalog: CatalogoReglas;
  rutasJerarquia: NodoRuta[];
  saFilterByEndpoint: Record<string, string>;
  suiteSelByEndpoint: Record<string, string>;
  syncInfoByEndpoint: Record<string, InfoSincronizacionHerencia>;
  syncRunningByEndpoint: Record<string, boolean>;
  tenantActualizarPrefillLoading: boolean;
  tenantCorpErrorByEndpoint: Record<string, string>;
  tenantCorpLoadingByEndpoint: Record<string, boolean>;
  tenantFilterByEndpoint: Record<string, string>;
  tenantGlobalActor: ActorTenantGlobal;
  tenantGlobalSelects: Record<string, GenericSelectOption[]>;
  tenantGlobales: TenantGlobal[];
  tenantSuperAdminsJerarquiaCounters: SaJerarquiaMeta[];
  tenantUpdateTargets: Array<{ id: string; label: string; meta?: { propio?: boolean } }>;
  usuariosDestinoSel: Record<string, string[]>;
  usuariosDisponibles: Estado['usuariosDisponibles'];
  vistasDesactivarSeleccion: Record<string, string[]>;
  vistas: VistaItem[];
  crearReglasJerarquiaSyncing: boolean;
  expandedModulos: Set<string>;
  bulkAllMode: Record<string, boolean>;
  result: Record<string, string>;
  resultData: Record<string, unknown>;
  reglasSearch: string;
  reglasTenantFilter: string;
  reglasHerenciaSyncBusy: boolean;
  vistaSearchByEndpoint: Record<string, string>;
  // Additional computed vars
  DIOS_REGLAS_ENDPOINT_IDS: Set<string>;
  PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
  ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA: Set<string>;
  saJerarquiaConCorporativo: boolean;
  saJerarquiaPosicion: { esRaizPrimera: boolean; esHijo: boolean; codigoPadre: string | null };
  saJerarquiaPosicionDropdown: { esRaizPrimera: boolean; esHijo: boolean; codigoPadre: string | null };
  padreTotalVistas: number | null;
  esJwtSoloTenantSuperAdmin: boolean;
  scopeJwtSaAlcanceJerarquiaValidado: boolean | undefined;
  saJerarquiaTieneCorporativoEnCountersEfectivo: boolean | undefined;
  tenantActualizarLoadedIdRef: React.MutableRefObject<string>;
  tenantActualizarLabelsRef: React.MutableRefObject<Partial<Record<string, string>>>;
  dominioPorSaMap: DominioPorSaMap;
  running: Record<string, boolean>;
  TENANT_SUPERADMIN_SCOPE_PREFIX: string;
  // Setters
  setDeltaByEndpoint: React.Dispatch<React.SetStateAction<Record<string, DeltaReglaGobernanza>>>;
  setDiosReglaAccionesSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setDiosReglaRecursosSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setHerenciaAsociadaDataByEndpoint: React.Dispatch<React.SetStateAction<Record<string, HerenciasAsociadasPorId>>>;
  setHerenciaAsociadaOptionsByEndpoint: React.Dispatch<React.SetStateAction<Record<string, GenericSelectOption[]>>>;
  setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setSaFilterByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setSuiteSelByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setSyncInfoByEndpoint: React.Dispatch<React.SetStateAction<Record<string, InfoSincronizacionHerencia>>>;
  setTenantFilterByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setUsuariosDestinoSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setVistasDesactivarSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setCrearReglasJerarquiaSyncing: React.Dispatch<React.SetStateAction<boolean>>;
  setExpandedModulos: React.Dispatch<React.SetStateAction<Set<string>>>;
  setReglasSearch: React.Dispatch<React.SetStateAction<string>>;
  setReglasTenantFilter: React.Dispatch<React.SetStateAction<string>>;
  setVistaSearchByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setBulkAllFor: (endpointId: string, enabled: boolean) => void;
  // Functions
  actorEsTenantSuperAdmin: () => boolean;
  actorEsTenantGlobalScope: () => boolean;
  actorEsTenantCorporativoScope: () => boolean;
  applyHerenciaAsociadaSelection: Estado['applyHerenciaAsociadaSelection'];
  applyPermAdminTenantGlobalSelection: Estado['applyPermAdminTenantGlobalSelection'];
  applyRuleToForm: Estado['applyRuleToForm'];
  applySuiteCatalogSelection: Estado['applySuiteCatalogSelection'];
  aplicarUsuariosDesdeJerarquiaRef: Estado['aplicarUsuariosDesdeJerarquiaRef'];
  actualizarReglasGlobalesSoloLectura: () => boolean;
  buildDiosReglaSaMetasMap: Estado['buildDiosReglaSaMetasMap'];
  cargarHerenciasPorUsuario: Estado['cargarHerenciasPorUsuario'];
  cargarUsuariosParaEndpoint: Estado['cargarUsuariosParaEndpoint'];
  consultaReglasGlobalesRamaCorporativo: (endpointId: string) => boolean;
  diosReglaAlcanceFormularioEditable: (endpoint: EndpointSpec) => boolean;
  endpointDisponibleParaScope: (endpoint: EndpointSpec) => boolean;
  endpointEsReglasGlobalesTenant: (endpointId: string) => boolean;
  fetchHerenciasAsociadasByTenantGlobal: Estado['fetchHerenciasAsociadasByTenantGlobal'];
  fetchHerenciasConReglasParaTenant: Estado['fetchHerenciasConReglasParaTenant'];
  fetchTenantCorporativosByGlobal: Estado['fetchTenantCorporativosByGlobal'];
  findReglaJerarquiaPorSa: Estado['findReglaJerarquiaPorSa'];
  getCatalogSelection: Estado['getCatalogSelection'];
  getCatalogoVistaIdsRelacionadas: (endpointId: string, suiteId?: string) => string[];
  getExtraVistaIdsReglaPlantillaCrear: (endpointId: string) => Set<string>;
  getSelectedRuleCatalogKey: (endpointId: string) => string;
  getBulkAllMode: (endpointId: string) => boolean;
  getPermisos: Estado['getPermisos'];
  getAccionesPorVistaDesdeRegla: (endpointId: string) => Map<string, string[]>;
  resolveActiveReglasEndpointId: () => string | null;
  resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
  resolverVistaDesdeRutasSeguridad: Estado['resolverVistaDesdeRutasSeguridad'];
  seleccionarTodasVistasDesactivar: Estado['seleccionarTodasVistasDesactivar'];
  getDiosReglaTenantsSel: (endpointId: string) => string[];
  getDiosReglaUsuariosPorTenantSel: Estado['getDiosReglaUsuariosPorTenantSel'];
  getFieldValue: (endpointId: string, fieldName: string) => string;
  getHeredaOptionsPermitidasPorTenantGlobal: (tgId: string) => HeredaGlobalOption[];
  getHerenciaGlobalOpcionesParaTG: () => HeredaGlobalOption[];
  getHerenciasUsuariosSeleccionadosParaPermUsuario: (tgId: string) => HeredaGlobalOption[];
  getPermisosCatalog: Estado['getPermisosCatalog'];
  getReglasPoliticasRuntimeSel: (endpointId: string) => string[];
  getReglasFiltradasPorTenant: (endpointId: string) => ReglaOption[];
  getTenantCorporativoOptions: (endpointId: string) => TenantCorporativoOption[];
  getTenantGlobalOptions: Estado['getTenantGlobalOptions'];
  getTenantGlobalOptionsForPermUsuario: () => HeredaGlobalOption[];
  getTenantGlobalesOpcionesPorSaActualizar: Estado['getTenantGlobalesOpcionesPorSaActualizar'];
  getCorporativoByHerencia: (heredaId: string) => string | null;
  getCorporativosDelTG: () => TenantCorporativoOption[];
  handleCatalogSeedDefaults: () => Promise<void>;
  hydrateData: Estado['hydrateData'];
  limpiarActualizarReglasAlCambiarSa: (endpointId: string) => void;
  modoSoloLecturaReglasDios: (endpoint: EndpointSpec) => boolean;
  permiteReglaDiosEnActualizarReglasGlobales: (saId?: string) => boolean;
  politicaRuntimeId: Estado['politicaRuntimeId'];
  politicaRuntimeLabel: Estado['politicaRuntimeLabel'];
  refreshReglasCatalogoPorSaActualizar: Estado['refreshReglasCatalogoPorSaActualizar'];
  reglaSinTenantGlobalMaterializado: Estado['reglaSinTenantGlobalMaterializado'];
  resolveDominioTenatPorSa: (dominioPorSa: DominioPorSaMap, tenantSuperAdminId: string) => string;
  resolveSaIdCanonicoParaReglas: (saId: string) => string;
  resolveSaJerarquiaMetasVisibles: Estado['resolveSaJerarquiaMetasVisibles'];
  runHerenciaSyncCheck: Estado['runHerenciaSyncCheck'];
  seleccionarReglaJerarquiaPorSaActualizar: Estado['seleccionarReglaJerarquiaPorSaActualizar'];
  seleccionarReglaParametrizadaPorTenantActualizar: Estado['seleccionarReglaParametrizadaPorTenantActualizar'];
  setCatalogSelectionFor: Estado['setCatalogSelectionFor'];
  setDiosReglaTenantsSelFor: Estado['setDiosReglaTenantsSelFor'];
  setDiosReglaUsuariosPorTenantFor: Estado['setDiosReglaUsuariosPorTenantFor'];
  setFieldValue: (endpointId: string, fieldName: string, value: string) => void;
  setPermisos: Estado['setPermisos'];
  toggleCatalogItem: (endpointId: string, key: 'vistas' | 'acciones', id: string, checked: boolean) => void;
  sincronizarContextoTenantGlobalPermUsuario: Estado['sincronizarContextoTenantGlobalPermUsuario'];
  sincronizarCatalogoReglasYHerencia: (endpointId: string) => Promise<void>;
  toggleReglaPoliticaRuntime: (endpointId: string, politicaId: string, checked: boolean) => void;
  // Render functions
  renderHerenciaAsociadaDetalle: (endpointId: string) => React.ReactElement | null;
  renderHerenciaSelectionBuilder: (endpoint: EndpointSpec) => React.ReactElement;
  renderPermisosBuilder: (endpoint: EndpointSpec) => React.ReactElement;
}

const ParametrosGobernanzaCtx = createContext<ParametrosGobernanzaCtxType | null>(null);

export function useParametrosGobernanzaCtx(): ParametrosGobernanzaCtxType {
  const ctx = useContext(ParametrosGobernanzaCtx);
  if (!ctx) throw new Error('useParametrosGobernanzaCtx debe usarse dentro de ParametrosGobernanzaCtx.Provider');
  return ctx;
}

export { ParametrosGobernanzaCtx };
