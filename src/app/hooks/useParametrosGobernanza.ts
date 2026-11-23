import { crearSincronizacionGobernanza } from '@/app/hooks/gobernanza/crearSincronizacionGobernanza';
import { crearContextoDiferido } from '@/app/utils/contextoDiferido';
/** @module Estado y coordinacion de gobernanza. Los selectores de dominio viven en services/gobernanza. */
import { GOBERNANZA_MODULO_PERMISOS, GOBERNANZA_MODULO_POLITICA_BYPASS, GOBERNANZA_MODULO_POLITICAS_RUNTIME, GOBERNANZA_MODULO_REGLAS, GOBERNANZA_MODULO_TENANT, gobernanzaModuloOperativoStub, type GobernanzaModuloConfig } from "@/app/config/gobernanza/support/gobernanzaModuloConfig";
import { getGobernanzaModuloCatalogoLocal } from "@/app/config/gobernanza/support/gobernanzaModulosCatalog";
import { crearCargaGobernanza } from "@/app/hooks/gobernanza/crearCargaGobernanza";
import { crearFormulariosGobernanza } from "@/app/hooks/gobernanza/crearFormulariosGobernanza";
import { crearHerenciasGobernanza } from "@/app/hooks/gobernanza/crearHerenciasGobernanza";
import { runEndpointLogic } from "@/app/hooks/gobernanza/support/runEndpointLogic";
import { useGobernanzaParametrizacionUi } from "@/app/hooks/gobernanza/support/useGobernanzaParametrizacionUi";
import { useParametrosGobernanzaModuloMenu } from "@/app/hooks/gobernanza/support/useParametrosGobernanzaModuloMenu";
import { useGobernanzaCargaInicialEffect, useGobernanzaCargaSelectsInlineEffect, useGobernanzaCatalogoCorporativoEffect, useGobernanzaCatalogoRefEffect, useGobernanzaContextoTenantEndpointEffect, useGobernanzaCorporativoAutomaticoEffect, useGobernanzaEndpointInicialEffect, useGobernanzaJerarquiaRecursosEffect, useGobernanzaNivelAutomaticoEffect, useGobernanzaPrefillActualizarTenantEffect, useGobernanzaPrefillTenantPropioEffect, useGobernanzaRefrescarHerenciasTrasCargaEffect, useGobernanzaSeccionBloqueadaEffect, useGobernanzaSeccionReglasEffect, useGobernanzaTargetActualizarEffect, useGobernanzaVistasPadreEffect } from "@/app/hooks/gobernanza/useGobernanzaCargaEffects";
import { useGobernanzaActualizarHerenciaAdminEffect, useGobernanzaCatalogoPermisoUsuarioEffect, useGobernanzaPrecargaHerenciaAdminEffect, useGobernanzaPrecargaPermisoUsuarioEffect, useGobernanzaPrefillFormularioInlineEffect, useGobernanzaPrefillReglaDiosEffect, useGobernanzaRestaurarHerenciaAdminEffect, useGobernanzaScopePermisoUsuarioEffect, useGobernanzaSeleccionHerenciaUsuarioEffect, useGobernanzaSincronizarHerenciaAdminEffect, useGobernanzaVisibilidadHerenciaAdminEffect } from "@/app/hooks/gobernanza/useGobernanzaHerenciasEffects";
import { useGobernanzaAccionesDiosInicialesEffect, useGobernanzaActualizarReglasPorSaEffect, useGobernanzaFiltroTenantReglasEffect, useGobernanzaHerenciaReglaCrearEffect, useGobernanzaPoliticasRuntimeEffect, useGobernanzaPrefillReglasTenantEffect, useGobernanzaPreseleccionReglaEndpointEffect, useGobernanzaRecorteCatalogoReglasEffect, useGobernanzaRecursosDiosInicialesEffect, useGobernanzaReglaPadreCrearEffect, useGobernanzaScopeActualizarReglasEffect, useGobernanzaSeleccionAccionesCrearEffect, useGobernanzaSeleccionVistasCrearEffect, useGobernanzaSuiteSeleccionadaEffect } from "@/app/hooks/gobernanza/useGobernanzaReglasEffects";
import { useGobernanzaRealtime } from "@/app/realtime/useGobernanzaRealtime";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import { conGuardiaRedireccion } from "@/app/router/redireccionRutasGuard";
import { getCorporativoListarCatalogoTenantCorporativo, getPermisosCreacionAdminTenantGlobal, postConfigPermisosCorporativoInicializarCatalogo } from "@/app/services/admin/parametrosGobernanzaService";
import { crearSelectoresPermisosGobernanza } from "@/app/services/gobernanza/selectoresPermisosGobernanzaService";
import { crearSelectoresReglasGobernanza } from "@/app/services/gobernanza/selectoresReglasGobernanzaService";
import { resolverSaJerarquiaPosicion, resolverSaJerarquiaTieneCorporativoEnCounters, resolverSecurityPlatformDesdeTenantSa, type SaPosicionJerarquia } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { diosReglaExecuteButtonClassName } from "@/app/services/gobernanza/support/diosReglaButtonStyles";
import { type DiosRecursoRow, type DiosRecursoSuiteJerarquia } from "@/app/services/gobernanza/support/diosReglaRecursosJerarquia";
import { esRutaHubGobernanzaPermisos, esRutaHubGobernanzaReglas, esRutaHubGobernanzaTenant, esRutaHubGobernanzaTenantGlobal, GOBERNANZA_TIPO_SECTION_PERMISOS_SA, GOBERNANZA_TIPO_SECTION_REGLAS_SA, GOBERNANZA_TIPO_SECTION_TENANT_GLOBAL, GOBERNANZA_TIPO_SECTION_TENANT_SUPER_ADMIN, normalizarGobernanzaMenuPath, resolverGobernanzaEndpointId } from "@/app/services/gobernanza/support/gobernanzaActionIds";
import { type GobernanzaCapabilityContext } from "@/app/services/gobernanza/support/gobernanzaEndpointCapabilities";
import { ENDPOINTS_BY_ID } from "@/app/services/gobernanza/support/gobernanzaEndpointCatalog";
import { gobernanzaEntityId } from "@/app/services/gobernanza/support/gobernanzaEntityId";
import { validarGobernanzaModuloInline } from "@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard";
import { endpointSpecOperativoDesdeCatalogo } from "@/app/services/gobernanza/support/gobernanzaModuloMenuMappers";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { ENDPOINTS } from "@/app/services/gobernanza/support/parametrosGobernanzaEndpoints";
import { fetchReglasTenantCached, invalidarReglasCache, invalidarSelectsGobernanzaCache, type HydrateBundle } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { computeRuleCatalogPermisosDigest, findReglaPlataformaPorSuperAdmin, idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, normalizePermisoRefId, pickArray, toMongoIdQueryParam, type Accion, type CatalogSelection, type ContextOption, type GenericSelectOption, type HeredaGlobalOption, type HeredaScope, type NodoRuta, type PermisoItem, type ReglaOption, type SaJerarquiaMeta, type TenantCorporativoOption, type TenantGlobal, type Vista } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { buildDominioPorSaMapFromSaMetas, findReglaTenantNoPlataformaPorSuperAdmin, normalizarTenantsSaMismoDominio, resolveDominioTenatPorSa } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { computePermisosCatalog } from "@/app/services/gobernanza/support/permisosCatalogLogic";
import { resolverCadenaAscSa, type SaJerarquiaCounterIndice } from "@/app/services/gobernanza/support/saJerarquiaCounterFilter";
import { fetchPoliticasRuntimeCatalogo, type PoliticaRuntime } from "@/app/services/politicasRuntimeService";
import { type JerarquiaResponse } from "@/app/services/tenantUsuariosService";
import { loadAllCardDesigns, persistAllCardDesigns, type GobernanzaCardDesign } from "@/app/types/gobernanza/support/gobernanzaCardDesignTypes";
import type { EndpointSection, EndpointSpec, ParametrosGobernanzaProps, RunEndpointOpts } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useCallback, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
export function useParametrosGobernanza({ mode = 'full', initialSection = 'tenant', lockedSection = null, allowedEndpointIds, initialEndpointId = null, syncRouteWithEndpoint = false, onRouteEndpointClear, cardDesignQueryParam = 'diseno', enableCardDesignEditor = true, inlineModuloConfig: inlineModuloConfigProp = null, inlineModuloSlug, shellVariant = 'full', menuPath: menuPathProp, preferredActionId: preferredActionIdProp = null, operacionesHub = false, tipoSection: tipoSectionProp = null, singleFormInline = false, }: ParametrosGobernanzaProps) {
    const { sets: parametrizacionUiSets } = useGobernanzaParametrizacionUi();
    const HIDDEN_ENDPOINT_IDS = parametrizacionUiSets.endpointIdsOcultosPanel;
    const RULES_ENDPOINT_IDS = parametrizacionUiSets.endpointIdsModoReglas;
    const SUPERADMIN_RULES_ENDPOINT_IDS = parametrizacionUiSets.endpointIdsModoReglasSuperadmin;
    const DIOS_REGLAS_ENDPOINT_IDS = parametrizacionUiSets.endpointIdsModoReglasDios;
    const PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS = parametrizacionUiSets.endpointIdsPermAdminActualizar;
    const ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN = parametrizacionUiSets.endpointIdsJerarquiaTgSelect;
    const ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA = parametrizacionUiSets.endpointIdsJerarquiaSaMulti;
    const { pathname } = useLocation();
    const explicitMenuPath = String(menuPathProp || '').trim();
    const resolvedMenuPath = explicitMenuPath || pathname || null;
    const effectiveOperacionesHub = useMemo(() => operacionesHub
        || esRutaHubGobernanzaPermisos(resolvedMenuPath)
        || esRutaHubGobernanzaReglas(resolvedMenuPath)
        || esRutaHubGobernanzaTenant(resolvedMenuPath)
        || esRutaHubGobernanzaTenantGlobal(resolvedMenuPath), [operacionesHub, resolvedMenuPath]);
    const effectiveTipoSection = useMemo(() => {
        const explicit = String(tipoSectionProp || '').trim().toLowerCase();
        if (explicit)
            return explicit;
        if (effectiveOperacionesHub && esRutaHubGobernanzaTenant(resolvedMenuPath)) {
            return GOBERNANZA_TIPO_SECTION_TENANT_SUPER_ADMIN;
        }
        if (effectiveOperacionesHub && esRutaHubGobernanzaTenantGlobal(resolvedMenuPath)) {
            return GOBERNANZA_TIPO_SECTION_TENANT_GLOBAL;
        }
        if (effectiveOperacionesHub && esRutaHubGobernanzaReglas(resolvedMenuPath)) {
            return GOBERNANZA_TIPO_SECTION_REGLAS_SA;
        }
        if (effectiveOperacionesHub && esRutaHubGobernanzaPermisos(resolvedMenuPath)) {
            return GOBERNANZA_TIPO_SECTION_PERMISOS_SA;
        }
        if (effectiveOperacionesHub && lockedSection === 'permisos') {
            return GOBERNANZA_TIPO_SECTION_PERMISOS_SA;
        }
        if (effectiveOperacionesHub && lockedSection === 'reglas') {
            return GOBERNANZA_TIPO_SECTION_REGLAS_SA;
        }
        return '';
    }, [tipoSectionProp, effectiveOperacionesHub, resolvedMenuPath, lockedSection]);
    const preferredActionId = String(preferredActionIdProp || '').trim() || null;
    const isRulesMode = mode === 'rules' || mode === 'superAdminRules';
    const shellModuloParametrizado = Boolean(lockedSection
        && !allowedEndpointIds
        && !isRulesMode
        && (inlineModuloSlug || lockedSection === 'permisos' || lockedSection === 'reglas' || lockedSection === 'tenant'));
    const compactShell = shellVariant === 'compact' || shellModuloParametrizado;
    const initialResolvedSection = lockedSection ?? initialSection;
    const [activeSection, setActiveSection] = useState<EndpointSection>(initialResolvedSection);
    const [searchParams, setSearchParams] = useSearchParams();
    const [endpointModal, setEndpointModal] = useState<EndpointSpec | null>(null);
    const [cardDesignById, setCardDesignById] = useState<Record<string, GobernanzaCardDesign>>(() => typeof window !== 'undefined' ? loadAllCardDesigns() : {});
    const updateCardDesignForEndpoint = useCallback((endpointId: string, next: GobernanzaCardDesign) => {
        setCardDesignById((prev) => {
            const merged = { ...prev, [endpointId]: next };
            persistAllCardDesigns(merged);
            return merged;
        });
    }, []);
    const [endpointSearch, setEndpointSearch] = useState('');
    const [reglasSearch, setReglasSearch] = useState('');
    const [vistaSearchByEndpoint, setVistaSearchByEndpoint] = useState<Record<string, string>>({});
    const [reglasTenantFilter, setReglasTenantFilter] = useState('');
    const [loadingData, setLoadingData] = useState(false);
    const [realtimeSyncing, setRealtimeSyncing] = useState(false);
    const realtimeConnected = useRealtimeConnectionStatus();
    const [running, setRunning] = useState<Record<string, boolean>>({});
    const [result, setResult] = useState<Record<string, string>>({});
    const [resultData, setResultData] = useState<Record<string, any>>({});
    const [formData, setFormData] = useState<Record<string, Record<string, string>>>({});
    const formDataRef = useRef<Record<string, Record<string, string>>>({});
    formDataRef.current = formData;
    const [permisoData, setPermisoData] = useState<Record<string, PermisoItem[]>>({});
    const [tenantGlobales, setTenantGlobales] = useState<TenantGlobal[]>([]);
    const [tenantSuperAdminsJerarquiaCounters, setTenantSuperAdminsJerarquiaCounters] = useState<SaJerarquiaMeta[]>([]);
    const [jerarquiaSaCounters, setJerarquiaSaCounters] = useState<SaJerarquiaCounterIndice[]>([]);
    const [diffPadreData, setDiffPadreData] = useState<{
        faltanEnHijo: {
            id: string;
            codigo: string | null;
            dominio: string | null;
            tipo: string | null;
            efecto: string | null;
            activo: boolean;
        }[];
        totalFaltantes: number;
        codigoPadre: string;
        faltanVistas: {
            id: string;
            name: string | null;
            path: string | null;
        }[];
        totalVistasHijoLeFaltan: number;
    } | null>(null);
    const [showDiffPadreModal, setShowDiffPadreModal] = useState(false);
    const [diffPoliticasSel, setDiffPoliticasSel] = useState<Set<string>>(new Set());
    const [diffVistasSel, setDiffVistasSel] = useState<Set<string>>(new Set());
    const [aplicandoDiffPadre, setAplicandoDiffPadre] = useState(false);
    const [vistas, setVistas] = useState<Vista[]>([]);
    const [acciones, setAcciones] = useState<Accion[]>([]);
    const [reglas, setReglas] = useState<ReglaOption[]>([]);
    const [contextos, setContextos] = useState<ContextOption[]>([]);
    const [ruleCatalog, setRuleCatalog] = useState<Record<string, any>>({});
    const ruleCatalogRef = useRef<Record<string, any>>({});
    useGobernanzaCatalogoRefEffect(crearContextoDiferido({ ruleCatalogRef: () => ruleCatalogRef, ruleCatalog: () => ruleCatalog }), [ruleCatalog]);
    const [, setDominioPlataformaSistema] = useState('');
    const dominioPorSaMap = useMemo(() => buildDominioPorSaMapFromSaMetas(tenantSuperAdminsJerarquiaCounters), [tenantSuperAdminsJerarquiaCounters]);
    const ruleCatalogPermisosDigest = useMemo(() => computeRuleCatalogPermisosDigest(ruleCatalog), [ruleCatalog]);
    const [heredaGlobalOptions, setHeredaGlobalOptions] = useState<HeredaGlobalOption[]>([]);
    const [heredaGlobalScopeById, setHeredaGlobalScopeById] = useState<Record<string, HeredaScope>>({});
    const [catalogSelection, setCatalogSelection] = useState<Record<string, CatalogSelection>>({});
    const [diosReglaAccionesSeleccion, setDiosReglaAccionesSeleccion] = useState<Record<string, string[]>>({});
    const reglaDiosAplicadaRef = useRef('');
    const reglaUsuarioAplicadaRef = useRef('');
    const [diosReglaRecursosSeleccion, setDiosReglaRecursosSeleccion] = useState<Record<string, string[]>>({});
    const [diosReglaTenantsSel, setDiosReglaTenantsSel] = useState<Record<string, string[]>>({});
    const [diosReglaUsuariosPorTenantSel, setDiosReglaUsuariosPorTenantSel] = useState<Record<string, Record<string, string[]>>>({});
    const [politicasRuntimeCatalog, setPoliticasRuntimeCatalog] = useState<PoliticaRuntime[]>([]);
    const [reglasPoliticasRuntimeSel, setReglasPoliticasRuntimeSel] = useState<Record<string, string[]>>({});
    const [bulkAllMode, setBulkAllMode] = useState<Record<string, boolean>>({});
    const [tenantCorporativos, setTenantCorporativos] = useState<TenantCorporativoOption[]>([]);
    const [tenantGlobalSelects, setTenantGlobalSelects] = useState<Record<string, GenericSelectOption[]>>({});
    const [tenantActualizarPrefillLoading, setTenantActualizarPrefillLoading] = useState(false);
    const tenantActualizarLoadedIdRef = useRef('');
    const tenantActualizarLabelsRef = useRef<Partial<Record<string, string>>>({});
    const [tenantGlobalActor, setTenantGlobalActor] = useState<{
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        /** Política efectiva del JWT para parametrizar herencia de reglas. */
        jwtTienePoliticaHerenciaRutas?: boolean;
        /** Alineado con listarSelects: counters con corporativo para este SA */
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        /** Un solo corporativo en tenantJerarquiaCounter para el SA → autollenar combo */
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        /** tipo_tenant del SA en JWT cuando counters ya tienen corporativo */
        tipoTenantAutoId?: string | null;
    }>({});
    const [, setTenantGlobalSelectsDebug] = useState<string>('');
    const [tenantCorpLoadingByEndpoint, setTenantCorpLoadingByEndpoint] = useState<Record<string, boolean>>({});
    const [tenantCorpErrorByEndpoint, setTenantCorpErrorByEndpoint] = useState<Record<string, string>>({});
    const [herenciasUsuario, setHerenciasUsuario] = useState<any[]>([]);
    const [herenciasExistentesPorTG, setHerenciasExistentesPorTG] = useState<Record<string, any[]>>({});
    const [herenciasPorUsuario, setHerenciasPorUsuario] = useState<Record<string, any[]>>({});
    const [loadingHerenciasPorUsuario, setLoadingHerenciasPorUsuario] = useState<Record<string, boolean>>({});
    const [herenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaOptionsByEndpoint] = useState<Record<string, GenericSelectOption[]>>({});
    const [herenciaAsociadaDataByEndpoint, setHerenciaAsociadaDataByEndpoint] = useState<Record<string, Record<string, any>>>({});
    const [vistasDesactivarSeleccion, setVistasDesactivarSeleccion] = useState<Record<string, string[]>>({});
    const [syncInfoByEndpoint, setSyncInfoByEndpoint] = useState<Record<string, any>>({});
    const [syncRunningByEndpoint, setSyncRunningByEndpoint] = useState<Record<string, boolean>>({});
    const [herenciaDetalle, setHerenciaDetalle] = useState<any | null>(null);
    const [reglasHerenciaSyncReport, setReglasHerenciaSyncReport] = useState<{
        lineas: string[];
        cambios: any[];
        reglaSeleccionada?: {
            id: string;
            nombre: string;
            fuente: string;
            vistasAntes: number;
            accionesAntes: number;
            vistasDespues: number;
            accionesDespues: number;
        };
        nuevasParametrizables?: any[];
    } | null>(null);
    const [reglasHerenciaSyncBusy, setReglasHerenciaSyncBusy] = useState(false);
    const [crearReglasJerarquiaSyncing, setCrearReglasJerarquiaSyncing] = useState(false);
    const [rutasJerarquia, setRutasJerarquia] = useState<NodoRuta[]>([]);
    const [diosRecursosJerarquiaTree, setDiosRecursosJerarquiaTree] = useState<DiosRecursoSuiteJerarquia[]>([]);
    const [diosRecursosJerarquiaFlat, setDiosRecursosJerarquiaFlat] = useState<DiosRecursoRow[]>([]);
    const [diosRecursosJerarquiaLoading, setDiosRecursosJerarquiaLoading] = useState(false);
    const [diosRecursosByFormId, setDiosRecursosByFormId] = useState<Record<string, DiosRecursoRow>>({});
    const [suiteSelByEndpoint, setSuiteSelByEndpoint] = useState<Record<string, string>>({});
    const [expandedModulos, setExpandedModulos] = useState<Set<string>>(new Set());
    const [usuariosDestinoSel, setUsuariosDestinoSel] = useState<Record<string, string[]>>({});
    const [usuariosDisponibles, setUsuariosDisponibles] = useState<Record<string, {
        id: string;
        label: string;
    }[]>>({});
    const [loadingUsuarios, setLoadingUsuarios] = useState<Record<string, boolean>>({});
    const jerarquiaUsuariosRef = useRef<JerarquiaResponse | null>(null);
    const hydrateLoadingPrevRef = useRef<boolean | null>(null);
    const hydrateSessionRef = useRef<{
        promise: Promise<void> | null;
        finishedAt: number;
    }>({
        promise: null,
        finishedAt: 0,
    });
    const HYDRATE_DEDUPE_MS = 45000;
    const diosJerarquiaLoadRef = useRef<{
        promise: Promise<void> | null;
        done: boolean;
    }>({
        promise: null,
        done: false,
    });
    const hydrateBundlesLoadedRef = useRef<Set<HydrateBundle>>(new Set());
    const hydrateDeferredRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [catalogSeedRunning, setCatalogSeedRunning] = useState(false);
    const [catalogItems, setCatalogItems] = useState<{
        iud: string;
        tipo_comprador: string;
        sigla: string;
        esDefault: boolean;
    }[]>([]);
    const [catalogItemsLoaded, setCatalogItemsLoaded] = useState(false);
    const [deltaByEndpoint, setDeltaByEndpoint] = useState<Record<string, any>>({});
    const [loadingDeltaByEndpoint, setLoadingDeltaByEndpoint] = useState<Record<string, boolean>>({});
    const [tenantFilterByEndpoint, setTenantFilterByEndpoint] = useState<Record<string, string>>({});
    const [saFilterByEndpoint, setSaFilterByEndpoint] = useState<Record<string, string>>({});
    const loadCatalogItems = async () => {
        try {
            const res = await getCorporativoListarCatalogoTenantCorporativo();
            setCatalogItems(Array.isArray(res?.data) ? res.data : []);
        }
        catch {
            // ignore
        }
        finally {
            setCatalogItemsLoaded(true);
        }
    };
    const handleCatalogSeedDefaults = async () => {
        setCatalogSeedRunning(true);
        try {
            const res = await postConfigPermisosCorporativoInicializarCatalogo();
            if (res?.sembrados?.length) {
                toast.success(`${res.sembrados.length} catÃ¡logo(s) por defecto creados`);
            }
            else {
                toast.info(res?.msg || 'Los catÃ¡logos por defecto ya existen');
            }
            await loadCatalogItems();
        }
        catch (err: any) {
            toast.error(err?.message || 'Error al inicializar');
        }
        finally {
            setCatalogSeedRunning(false);
        }
    };
    const tenantPrimaryForms = useMemo(() => {
        if (mode === 'superAdminRules') {
            return { rules: null, superAdmin: null, tenantGlobal: null };
        }
        if (mode === 'rules') {
            return {
                rules: ENDPOINTS.find((e) => e.id === 'tenant-crear-global-reglas') || null,
                superAdmin: null,
                tenantGlobal: null
            };
        }
        return {
            rules: null,
            superAdmin: ENDPOINTS.find((e) => e.id === 'tenant-crear-global-admin') || null,
            tenantGlobal: ENDPOINTS.find((e) => e.id === 'tenant-crear-global-usuario') || null
        };
    }, [mode]);
    const visibleTenantPrimaryForms = useMemo(() => {
        if (mode === 'superAdminRules')
            return [];
        if (allowedEndpointIds)
            return [];
        if (isRulesMode)
            return tenantPrimaryForms.rules ? [tenantPrimaryForms.rules] : [];
        // modo superAdmin: flujo tenantSuperAdmin -> tenantGlobal y listados SA (pantalla TenantSuperAdmin)
        if (mode === 'superAdmin') {
            return tenantPrimaryForms.superAdmin ? [tenantPrimaryForms.superAdmin] : [];
        }
        // modo full: flujo puro tenantGlobal (Descendencia) en ParametrosGobernanza
        const items = [];
        if (tenantPrimaryForms.tenantGlobal)
            items.push(tenantPrimaryForms.tenantGlobal);
        return items;
    }, [allowedEndpointIds, isRulesMode, mode, tenantPrimaryForms]);
    const actorTieneScopeTenantSuperAdmin = Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
    const actorTieneGlobal = Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim());
    const actorTieneScopeTenantGlobal = actorTieneGlobal && !actorTieneScopeTenantSuperAdmin;
    const tenantGlobalSelectsLoaded = useMemo(() => Object.keys(tenantGlobalSelects || {}).length > 0, [tenantGlobalSelects]);
    const tenantUpdateTargets = useMemo(() => {
        const actorTenantSuperAdminId = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
        if (!actorTenantSuperAdminId)
            return [];
        return tenantSuperAdminsJerarquiaCounters
            .filter((tenant) => {
            const id = String(tenant?.id || '').trim();
            return Boolean(id && id !== actorTenantSuperAdminId);
        })
            .map((tenant) => ({
            id: String(tenant.id),
            label: String(tenant.label || '').trim() ||
                `${tenant.codigoJerarquia || 'SA'}${tenant.rolNombre ? ` · ${tenant.rolNombre}` : ''}${tenant.coporativoNombre ? ` · ${tenant.coporativoNombre}` : ''}`,
            meta: { scope: 'tenantSuperAdmin' as const },
        }));
    }, [tenantGlobalActor, tenantSuperAdminsJerarquiaCounters]);
    const { endpointDisponibleParaScope, diosReglasDisponibleModal, modoSoloLecturaReglasDios, diosReglaAlcanceFormularioEditable, puedeMostrarToolbarSincronizarDios, resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint, snapshotHerenciaPermisos, getFieldValue, resolveRolSaReglasGlobales, permiteReglaDiosEnActualizarReglasGlobales, actualizarReglasGlobalesSoloLectura, consultaReglasGlobalesRamaCorporativo, resolveTenantGlobalIdFromRule, buildCatalogSelectionFromReglaGlobal, getCatalogSelection, resolveTenantGlobalParaReglasEndpoint, resolveSaParaReglasGlobalesEndpoint, endpointEsReglasGlobalesTenant, getReglasFiltradasPorTenant, normTenantIdReglas, resolveSaIdsEquivalentes, resolveSaIdCanonicoParaReglas, reglaSinTenantGlobalMaterializado, findReglaJerarquiaPorSa, findReglaTechoJerarquiaSa, findReglaViewPorTenantGlobal, tenantGlobalesOpcionesDesdeReglasPorSa, getBulkAllMode, politicaRuntimeId, politicaRuntimeLabel, parsePoliticasRuntimeIdsFromRule, appendPoliticasRuntimeIdsToBody, getReglasPoliticasRuntimeSel, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, buildDiosReglaSaMetasMap } = crearSelectoresReglasGobernanza(crearContextoDiferido({ actorTieneScopeTenantSuperAdmin: () => actorTieneScopeTenantSuperAdmin, mode: () => mode, actorTieneGlobal: () => actorTieneGlobal, actorTieneScopeTenantGlobal: () => actorTieneScopeTenantGlobal, DIOS_REGLAS_ENDPOINT_IDS: () => DIOS_REGLAS_ENDPOINT_IDS, esJwtSoloTenantSuperAdmin: () => esJwtSoloTenantSuperAdmin, scopeJwtSaAlcanceJerarquiaValidado: () => scopeJwtSaAlcanceJerarquiaValidado, tenantGlobalActor: () => tenantGlobalActor, endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, formData: () => formData, contextos: () => contextos, saFilterByEndpoint: () => saFilterByEndpoint, tenantSuperAdminsJerarquiaCounters: () => tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters: () => jerarquiaSaCounters, catalogSelection: () => catalogSelection, tenantFilterByEndpoint: () => tenantFilterByEndpoint, tenantGlobales: () => tenantGlobales, reglas: () => reglas, ruleCatalog: () => ruleCatalog, tenantGlobalSelects: () => tenantGlobalSelects, bulkAllMode: () => bulkAllMode, reglasPoliticasRuntimeSel: () => reglasPoliticasRuntimeSel, diosReglaTenantsSel: () => diosReglaTenantsSel, diosReglaUsuariosPorTenantSel: () => diosReglaUsuariosPorTenantSel }));
    const esJwtSoloTenantSuperAdmin = useMemo(() => {
        const tsa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
        const tg = String(tenantGlobalActor?.tenantGlobalId || '').trim();
        const tc = String(tenantGlobalActor?.tenantCorporativoId || '').trim();
        return Boolean(tsa && !tg && !tc);
    }, [tenantGlobalActor]);
    const saJerarquiaTieneCorporativoEnCountersEfectivo = useMemo((): boolean | undefined => resolverSaJerarquiaTieneCorporativoEnCounters(String(tenantGlobalActor?.tenantSuperAdminId || '').trim(), jerarquiaSaCounters, tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters), [
        tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters,
        jerarquiaSaCounters,
    ]);
    const saJerarquiaConCorporativo = saJerarquiaTieneCorporativoEnCountersEfectivo === true;
    const saJerarquiaPosicion = useMemo((): SaPosicionJerarquia => resolverSaJerarquiaPosicion(String(tenantGlobalActor?.tenantSuperAdminId || '').trim(), jerarquiaSaCounters), [tenantGlobalActor?.tenantSuperAdminId, jerarquiaSaCounters]);
    const saIdSeleccionadoActualizar = String(saFilterByEndpoint['tenant-actualizar-global-reglas'] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
    const saJerarquiaPosicionDropdown = useMemo((): SaPosicionJerarquia => resolverSaJerarquiaPosicion(saIdSeleccionadoActualizar, jerarquiaSaCounters), [saIdSeleccionadoActualizar, jerarquiaSaCounters]);
    const [padreTotalVistas, setPadreTotalVistas] = useState<number | null>(null);
    useGobernanzaVistasPadreEffect(crearContextoDiferido({ saJerarquiaPosicionDropdown: () => saJerarquiaPosicionDropdown, saIdSeleccionadoActualizar: () => saIdSeleccionadoActualizar, setPadreTotalVistas: () => setPadreTotalVistas, setDiffPadreData: () => setDiffPadreData }), [saJerarquiaPosicionDropdown.esHijo, saIdSeleccionadoActualizar]);
    const saPuedeSincronizarJerarquia = saJerarquiaPosicion.esRaizPrimera || saJerarquiaPosicion.esHijo;
    const scopeJwtSaAlcanceJerarquiaValidado = useMemo(() => esJwtSoloTenantSuperAdmin &&
        saJerarquiaTieneCorporativoEnCountersEfectivo !== undefined, [esJwtSoloTenantSuperAdmin, saJerarquiaTieneCorporativoEnCountersEfectivo]);
    const diosReglaDiosExecuteDisabledReason = (() => {
        if (!esJwtSoloTenantSuperAdmin)
            return undefined;
        if (saJerarquiaTieneCorporativoEnCountersEfectivo === undefined) {
            return 'Validando alcance JWT en tenantJerarquiaCounter… Recarga datos si el botón no se habilita.';
        }
        return undefined;
    })();
    const diosReglaDiosExecuteButtonClassName = diosReglaExecuteButtonClassName(scopeJwtSaAlcanceJerarquiaValidado, esJwtSoloTenantSuperAdmin);
    const allowedSet = useMemo(() => (allowedEndpointIds ? new Set(allowedEndpointIds) : null), [allowedEndpointIds]);
    const availableEndpoints = useMemo(() => {
        // allowedEndpointIds overrides everything: muestra exactamente esos IDs sin filtros de ocultación
        if (allowedSet)
            return ENDPOINTS.filter((e) => allowedSet.has(e.id));
        return mode === 'rules'
            ? ENDPOINTS.filter((endpoint) => RULES_ENDPOINT_IDS.has(endpoint.id))
            : mode === 'superAdminRules'
                ? ENDPOINTS.filter((endpoint) => SUPERADMIN_RULES_ENDPOINT_IDS.has(endpoint.id))
                : mode === 'superAdmin'
                    ? ENDPOINTS.filter((endpoint) => endpoint.actor === 'tenantSuperAdmin' && !RULES_ENDPOINT_IDS.has(endpoint.id) && !HIDDEN_ENDPOINT_IDS.has(endpoint.id))
                    : ENDPOINTS.filter((endpoint) => !RULES_ENDPOINT_IDS.has(endpoint.id) && !HIDDEN_ENDPOINT_IDS.has(endpoint.id));
    }, [mode, allowedSet, parametrizacionUiSets]);
    const sectionCounts = useMemo(() => availableEndpoints.reduce((acc, endpoint) => {
        acc[endpoint.section] += 1;
        return acc;
    }, { tenant: 0, permisos: 0, corporativo: 0, reglas: 0 } as Record<EndpointSection, number>), [availableEndpoints]);
    const endpointsBySection = useMemo(() => {
        const esSA = Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        const esTG = Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim()) && !esSA;
        const esCorp = Boolean(String(tenantGlobalActor?.tenantCorporativoId || '').trim()) && !esSA && !esTG;
        return availableEndpoints.filter((e) => e.section === activeSection && (!e.primary || !!allowedEndpointIds))
            .filter((e) => {
            // El GET «Listar tenantSuperAdmin (rama JWT)» vive en la pagina TenantSuperAdmin, no en el panel full
            if (e.id === 'tenant-listar-libres-superadmin' && mode === 'full')
                return false;
            if (activeSection === 'tenant' && (e.id === 'tenant-listar-libres-superadmin' || e.id === 'tenant-listar-libres-tenantglobal')) {
                return true;
            }
            if (e.actor === 'tenantSuperAdmin' && !esSA)
                return false;
            // Misma regla que endpointDisponibleParaScope (TG): visible para SA o TG, no solo corporativo.
            if (e.actor === 'tenantGlobal' && !esTG && !esSA)
                return false;
            // parametrizacion: solo SA y TG pueden asignar, no corporativo
            if (e.id === 'perm-usuario-tenant-global' && esCorp)
                return false;
            return true;
        })
            .filter((e) => {
            const q = endpointSearch.trim().toLowerCase();
            if (!q)
                return true;
            return (e.title.toLowerCase().includes(q) ||
                e.path.toLowerCase().includes(q) ||
                e.description.toLowerCase().includes(q) ||
                e.method.toLowerCase().includes(q));
        });
    }, [activeSection, endpointSearch, tenantGlobalActor, availableEndpoints, mode]);
    const endpointNavItems = useMemo(() => {
        const seen = new Set<string>();
        const out: EndpointSpec[] = [];
        for (const p of visibleTenantPrimaryForms) {
            if (!seen.has(p.id)) {
                seen.add(p.id);
                out.push(p);
            }
        }
        for (const e of endpointsBySection) {
            if (!seen.has(e.id)) {
                seen.add(e.id);
                out.push(e);
            }
        }
        return out;
    }, [visibleTenantPrimaryForms, endpointsBySection]);
    const designRouteId = (searchParams.get(cardDesignQueryParam) ?? '').trim();
    const designRouteEndpoint = useMemo(() => (designRouteId ? ENDPOINTS.find((e) => e.id === designRouteId) ?? null : null), [designRouteId]);
    const gobernanzaCapabilityContext = useMemo<GobernanzaCapabilityContext>(() => ({
        mode,
        tenantSuperAdminId: tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalId: tenantGlobalActor?.tenantGlobalId,
        tenantCorporativoId: tenantGlobalActor?.tenantCorporativoId,
        saJerarquiaConCorporativo,
        saJerarquiaTieneCorporativoEnCounters: saJerarquiaTieneCorporativoEnCountersEfectivo,
        parametrizacionUi: parametrizacionUiSets,
    }), [mode, tenantGlobalActor, saJerarquiaConCorporativo, saJerarquiaTieneCorporativoEnCountersEfectivo, parametrizacionUiSets]);
    const inlineModuloResolved = useMemo((): GobernanzaModuloConfig | null => {
        if (inlineModuloConfigProp)
            return inlineModuloConfigProp;
        if (inlineModuloSlug) {
            const local = getGobernanzaModuloCatalogoLocal(inlineModuloSlug);
            return gobernanzaModuloOperativoStub(inlineModuloSlug, local
                ? { section: local.section, label: local.label, description: local.description }
                : undefined);
        }
        if (mode === 'full' && !allowedEndpointIds && !lockedSection && !isRulesMode && activeSection === 'tenant') {
            return gobernanzaModuloOperativoStub(GOBERNANZA_MODULO_TENANT.slug, {
                section: GOBERNANZA_MODULO_TENANT.section,
                label: GOBERNANZA_MODULO_TENANT.label,
                description: GOBERNANZA_MODULO_TENANT.description,
                submenuTitle: GOBERNANZA_MODULO_TENANT.submenuTitle,
                submenuHint: GOBERNANZA_MODULO_TENANT.submenuHint,
            });
        }
        if (mode === 'full' && !allowedEndpointIds && !isRulesMode && activeSection === 'permisos') {
            return gobernanzaModuloOperativoStub(GOBERNANZA_MODULO_PERMISOS.slug, {
                section: GOBERNANZA_MODULO_PERMISOS.section,
                label: GOBERNANZA_MODULO_PERMISOS.label,
                description: GOBERNANZA_MODULO_PERMISOS.description,
                submenuTitle: GOBERNANZA_MODULO_PERMISOS.submenuTitle,
                submenuHint: GOBERNANZA_MODULO_PERMISOS.submenuHint,
            });
        }
        if (mode === 'full' && !allowedEndpointIds && activeSection === 'reglas') {
            return gobernanzaModuloOperativoStub(GOBERNANZA_MODULO_REGLAS.slug, {
                section: GOBERNANZA_MODULO_REGLAS.section,
                label: GOBERNANZA_MODULO_REGLAS.label,
                description: GOBERNANZA_MODULO_REGLAS.description,
                submenuTitle: GOBERNANZA_MODULO_REGLAS.submenuTitle,
                submenuHint: GOBERNANZA_MODULO_REGLAS.submenuHint,
            });
        }
        return null;
    }, [inlineModuloConfigProp, inlineModuloSlug, mode, allowedEndpointIds, lockedSection, isRulesMode, activeSection]);
    const useModuloInlineFlow = Boolean(inlineModuloResolved && activeSection === inlineModuloResolved.section);
    const esModuloPoliticaBypass = inlineModuloSlug === GOBERNANZA_MODULO_POLITICA_BYPASS.slug
        || inlineModuloResolved?.slug === GOBERNANZA_MODULO_POLITICA_BYPASS.slug;
    const esModuloPoliticasRuntime = inlineModuloSlug === GOBERNANZA_MODULO_POLITICAS_RUNTIME.slug
        || inlineModuloResolved?.slug === GOBERNANZA_MODULO_POLITICAS_RUNTIME.slug;
    const esModuloPoliticaEspecial = esModuloPoliticaBypass || esModuloPoliticasRuntime;
    const inlineModuloMenu = useParametrosGobernanzaModuloMenu({
        moduloSlug: inlineModuloResolved?.slug,
        menuPath: resolvedMenuPath,
        preferredActionId,
        operacionesHub: effectiveOperacionesHub,
        tipoSection: effectiveTipoSection || null,
        enabled: Boolean(inlineModuloSlug) || useModuloInlineFlow,
        syncDefaultAction: !effectiveOperacionesHub && !resolvedMenuPath,
        allowedEndpointIds,
    });
    const resolveAccionMenuDesdeEndpointTab = useCallback((endpoint: EndpointSpec) => {
        const tabId = String(endpoint?.id || '').trim();
        if (!tabId)
            return inlineModuloMenu.activeAccionMenu;
        return (inlineModuloMenu.menuAcciones?.find((a) => a.id === tabId)
            ?? inlineModuloMenu.menuAcciones?.find((a) => a.configSlug === tabId)
            ?? inlineModuloMenu.menuAcciones?.find((a) => resolverGobernanzaEndpointId({
                endpointId: a.endpointId,
                id: a.id,
                formularioComponent: a.formularioComponent,
                menuPath: a.menuPath,
            }) === tabId)
            ?? null);
    }, [inlineModuloMenu.menuAcciones, inlineModuloMenu.activeAccionMenu]);
    const resolveEndpointInlineDesdeMenu = useCallback((endpoint: EndpointSpec): EndpointSpec => {
        if (!useModuloInlineFlow)
            return endpoint;
        const accion = resolveAccionMenuDesdeEndpointTab(endpoint);
        const catalogId = resolverGobernanzaEndpointId({
            endpointId: accion?.endpointId,
            formularioComponent: accion?.formularioComponent ?? inlineModuloMenu.config.formularioComponent,
            menuPath: accion?.menuPath,
            id: endpoint.id,
        });
        const base = catalogId && ENDPOINTS_BY_ID[catalogId]
            ? ENDPOINTS_BY_ID[catalogId]
            : ENDPOINTS_BY_ID[endpoint.id]
                ? ENDPOINTS_BY_ID[endpoint.id]
                : null;
        if (!base)
            return endpoint;
        return endpointSpecOperativoDesdeCatalogo(base, {
            id: catalogId || base.id,
            title: String(accion?.shortLabel || accion?.title || base.title).trim(),
            description: String(accion?.description || base.description).trim(),
        });
    }, [useModuloInlineFlow, resolveAccionMenuDesdeEndpointTab, inlineModuloMenu.config.formularioComponent]);
    const esFormularioHojaPublicado = useMemo(() => {
        if (effectiveOperacionesHub || !resolvedMenuPath)
            return false;
        const pathKey = normalizarGobernanzaMenuPath(resolvedMenuPath).toLowerCase();
        return (inlineModuloMenu.menuConfigs ?? []).some((cfg) => {
            const cfgPath = normalizarGobernanzaMenuPath(cfg.menuPath || cfg.frontPath || cfg.rutaPath)?.toLowerCase();
            return cfgPath && cfgPath === pathKey;
        });
    }, [effectiveOperacionesHub, resolvedMenuPath, inlineModuloMenu.menuConfigs]);
    const inlineModuloValidacion = useMemo(() => {
        if (!useModuloInlineFlow || !inlineModuloResolved)
            return null;
        const accion = inlineModuloMenu.activeAccionMenu;
        return validarGobernanzaModuloInline({
            config: {
                ...inlineModuloMenu.config,
                formularioComponent: accion?.formularioComponent ?? inlineModuloMenu.config.formularioComponent,
                menuPath: accion?.menuPath ?? inlineModuloMenu.config.menuPath,
                rutaId: accion?.rutaId ?? inlineModuloMenu.config.rutaId,
            },
            activeEndpoint: inlineModuloMenu.activeEndpoint,
            menuEndpointIds: inlineModuloMenu.endpoints.map((e) => e.id),
            menuDesdeApi: inlineModuloMenu.menuDesdeApi,
            menuLoading: inlineModuloMenu.menuLoading,
            paginaComponent: 'ParametrosGobernanza',
            accionMenu: accion,
            operacionesHub: effectiveOperacionesHub,
        });
    }, [useModuloInlineFlow, inlineModuloResolved, inlineModuloMenu, effectiveOperacionesHub]);
    const inlineModuloEndpointIds = useMemo(() => new Set(inlineModuloMenu.endpoints.map((e) => e.id)), [inlineModuloMenu.endpoints]);
    const clearDesignRoute = useCallback(() => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete(cardDesignQueryParam);
            return next;
        }, { replace: true });
    }, [cardDesignQueryParam, setSearchParams]);
    const lastOpenedRouteEndpointRef = useRef<string | undefined>(undefined);
    const sincronizarReglasPermUsuarioTenantGlobal = conGuardiaRedireccion(async () => {
        const endpointId = 'perm-usuario-tenant-global';
        const tgSel = String(getFieldValue(endpointId, 'tenantGlobalScope') || '').trim();
        if (!tgSel) {
            toast.warning('Selecciona TenantGlobal antes de sincronizar reglas.');
            return;
        }
        setReglasHerenciaSyncBusy(true);
        try {
            const qsSync = new URLSearchParams();
            qsSync.set('tenantGlobal', tgSel);
            qsSync.set('incluirSuperAdmin', 'false');
            qsSync.set('soloActivos', 'true');
            qsSync.set('sincronizar', 'true');
            try {
                const syncPayload: any = await getPermisosCreacionAdminTenantGlobal(qsSync);
                const ctxSync = Number(syncPayload?.sincronizacionResumen?.contextosSincronizados ?? 0);
                if (ctxSync > 0) {
                    toast.info(`Servidor alineó ${ctxSync} contexto(s) de herencia con reglas.`);
                }
            }
            catch (syncErr: any) {
                toast.warning(String(syncErr?.message || syncErr || 'GET sincronizar herencias no disponible; se sigue con recarga local.'));
            }
            await hydrateData({ force: true });
            const herenciasTg = await cargarHerenciasExistentesTG(tgSel);
            await cargarUsuariosParaEndpoint(endpointId, tgSel);
            setFieldValue(endpointId, 'heredaGlobal', '');
            setSuiteSelByEndpoint((prev) => ({ ...prev, [endpointId]: '' }));
            const usuariosSel = new Set((usuariosDestinoSel[endpointId] || []).map((id) => String(id).trim()).filter(Boolean));
            aplicarHeredaYCatalogoPermUsuario(endpointId, tgSel, herenciasTg, Array.from(usuariosSel));
            setPermisos(endpointId, [{ vistaId: '', accionId: [] }]);
            toast.success(herenciasTg.length
                ? 'Catálogo actualizado: herencias y reglas releídas; checks según parametrización existente de usuarios seleccionados.'
                : 'Catálogo actualizado. Marca usuarios destino y herencia para continuar.');
        }
        catch (error: any) {
            toast.error(String(error?.message || 'No se pudo sincronizar reglas'));
        }
        finally {
            setReglasHerenciaSyncBusy(false);
        }
    });
    useGobernanzaEndpointInicialEffect(crearContextoDiferido({ initialEndpointId: () => initialEndpointId, lastOpenedRouteEndpointRef: () => lastOpenedRouteEndpointRef, availableEndpoints: () => availableEndpoints, setActiveSection: () => setActiveSection, setEndpointModal: () => setEndpointModal }), [initialEndpointId, availableEndpoints]);
    const { hydrateData } = crearCargaGobernanza(crearContextoDiferido({ hydrateSessionRef: () => hydrateSessionRef, HYDRATE_DEDUPE_MS: () => HYDRATE_DEDUPE_MS, setLoadingData: () => setLoadingData, inlineModuloMenu: () => inlineModuloMenu, endpointModal: () => endpointModal, preferredActionId: () => preferredActionId, initialEndpointId: () => initialEndpointId, mode: () => mode, activeSection: () => activeSection, isRulesMode: () => isRulesMode, effectiveOperacionesHub: () => effectiveOperacionesHub, hydrateBundlesLoadedRef: () => hydrateBundlesLoadedRef, setTenantGlobalActor: () => setTenantGlobalActor, setTenantGlobalSelects: () => setTenantGlobalSelects, setTenantGlobalSelectsDebug: () => setTenantGlobalSelectsDebug, setTenantSuperAdminsJerarquiaCounters: () => setTenantSuperAdminsJerarquiaCounters, setJerarquiaSaCounters: () => setJerarquiaSaCounters, jerarquiaUsuariosRef: () => jerarquiaUsuariosRef, setTenantGlobales: () => setTenantGlobales, setTenantCorporativos: () => setTenantCorporativos, setVistas: () => setVistas, setAcciones: () => setAcciones, setHerenciasUsuario: () => setHerenciasUsuario, setDominioPlataformaSistema: () => setDominioPlataformaSistema, setReglas: () => setReglas, setRuleCatalog: () => setRuleCatalog, setContextos: () => setContextos, setHeredaGlobalOptions: () => setHeredaGlobalOptions, setHeredaGlobalScopeById: () => setHeredaGlobalScopeById, setRutasJerarquia: () => setRutasJerarquia, hydrateDeferredRef: () => hydrateDeferredRef }));
    useGobernanzaCargaInicialEffect(crearContextoDiferido({ hydrateData: () => hydrateData }), []);
    useGobernanzaRealtime(async (evento) => {
        const scopes = new Set(evento?.scopes || []);
        const bundles = new Set<HydrateBundle>();
        if (scopes.has('reglas')) {
            invalidarReglasCache();
            bundles.add('reglas');
        }
        if (scopes.has('herencias'))
            bundles.add('herencias');
        if (scopes.has('vistas'))
            bundles.add('vistas');
        if (scopes.has('acciones'))
            bundles.add('acciones');
        if (scopes.has('selects')) {
            invalidarSelectsGobernanzaCache();
            bundles.add('selects');
        }
        if (scopes.has('jerarquiaRutas'))
            bundles.add('jerarquiaRutas');
        if (scopes.has('jerarquiaUsuarios'))
            bundles.add('jerarquiaUsuarios');
        if (!bundles.size)
            return;
        setRealtimeSyncing(true);
        try {
            await hydrateData({ force: true, bundles });
            if (scopes.has('reglas')) {
                const endpointId = resolveActiveReglasEndpointId();
                if (endpointId === 'tenant-actualizar-global-reglas') {
                    const saSeleccionado = String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
                    if (saSeleccionado) {
                        const { rulesMap } = await refreshReglasCatalogoPorSaActualizar(endpointId, saSeleccionado);
                        seleccionarReglaJerarquiaPorSaActualizar(endpointId, saSeleccionado, rulesMap);
                    }
                }
            }
        }
        finally {
            setRealtimeSyncing(false);
        }
    });
    useGobernanzaCargaSelectsInlineEffect(crearContextoDiferido({ inlineModuloMenu: () => inlineModuloMenu, hydrateBundlesLoadedRef: () => hydrateBundlesLoadedRef, hydrateData: () => hydrateData }), [inlineModuloMenu.activeEndpoint?.id]);
    useGobernanzaJerarquiaRecursosEffect(crearContextoDiferido({ mode: () => mode, diosJerarquiaLoadRef: () => diosJerarquiaLoadRef, setDiosRecursosJerarquiaLoading: () => setDiosRecursosJerarquiaLoading, setDiosRecursosJerarquiaTree: () => setDiosRecursosJerarquiaTree, setDiosRecursosJerarquiaFlat: () => setDiosRecursosJerarquiaFlat, setDiosRecursosByFormId: () => setDiosRecursosByFormId }), [mode]);
    useGobernanzaSeccionReglasEffect(crearContextoDiferido({ isRulesMode: () => isRulesMode, activeSection: () => activeSection, setActiveSection: () => setActiveSection }), [isRulesMode, activeSection]);
    useGobernanzaSeccionBloqueadaEffect(crearContextoDiferido({ isRulesMode: () => isRulesMode, lockedSection: () => lockedSection, setActiveSection: () => setActiveSection, initialSection: () => initialSection }), [initialSection, isRulesMode, lockedSection]);
    useGobernanzaCatalogoCorporativoEffect(crearContextoDiferido({ endpointModal: () => endpointModal, setCatalogItemsLoaded: () => setCatalogItemsLoaded, loadCatalogItems: () => loadCatalogItems }), [endpointModal?.id]);
    const setFieldValue = (endpointId: string, key: string, value: string) => {
        const texto: unknown = value !== null && typeof value === 'object' ? gobernanzaEntityId(value) : value;
        setFormData((prev) => ({ ...prev, [endpointId]: { ...(prev[endpointId] || {}), [key]: texto as string } }));
    };
    useGobernanzaCorporativoAutomaticoEffect(crearContextoDiferido({ tenantGlobalActor: () => tenantGlobalActor, saJerarquiaConCorporativo: () => saJerarquiaConCorporativo, tenantGlobalSelects: () => tenantGlobalSelects, setFormData: () => setFormData }), [
        tenantGlobalActor,
        tenantGlobalSelects.coporativo,
        tenantGlobalSelects.nvlGeneracionTenant,
        saJerarquiaConCorporativo,
    ]);
    useGobernanzaNivelAutomaticoEffect(crearContextoDiferido({ getFieldValue: () => getFieldValue, tenantGlobalActor: () => tenantGlobalActor, tenantGlobalSelects: () => tenantGlobalSelects, setFieldValue: () => setFieldValue }), [tenantGlobalSelects.nvlGeneracionTenant, tenantGlobalActor?.rol]);
    useGobernanzaTargetActualizarEffect(crearContextoDiferido({ formData: () => formData, tenantUpdateTargets: () => tenantUpdateTargets, setFieldValue: () => setFieldValue }), [formData, tenantUpdateTargets]);
    useGobernanzaPrefillActualizarTenantEffect(crearContextoDiferido({ endpointModal: () => endpointModal, tenantActualizarLoadedIdRef: () => tenantActualizarLoadedIdRef, formData: () => formData, setTenantActualizarPrefillLoading: () => setTenantActualizarPrefillLoading, tenantActualizarLabelsRef: () => tenantActualizarLabelsRef, setFormData: () => setFormData }), [endpointModal?.id, formData?.['tenant-actualizar-global']?.id]);
    useGobernanzaPrefillTenantPropioEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, tenantGlobalActor: () => tenantGlobalActor, formData: () => formData, tenantActualizarLoadedIdRef: () => tenantActualizarLoadedIdRef, setTenantActualizarPrefillLoading: () => setTenantActualizarPrefillLoading, tenantActualizarLabelsRef: () => tenantActualizarLabelsRef, setFormData: () => setFormData }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        singleFormInline,
        availableEndpoints,
        tenantGlobalActor?.tenantGlobalId,
        formData?.['tenant-global-actualizar-propio']?.id,
    ]);
    useGobernanzaContextoTenantEndpointEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, tenantActualizarLoadedIdRef: () => tenantActualizarLoadedIdRef, tenantActualizarLabelsRef: () => tenantActualizarLabelsRef, setTenantActualizarPrefillLoading: () => setTenantActualizarPrefillLoading }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        singleFormInline,
        availableEndpoints,
    ]);
    const setCatalogSelectionFor = (endpointId: string, next: CatalogSelection) => {
        setCatalogSelection((prev) => ({
            ...prev,
            [endpointId]: {
                vistas: next.vistas.map((id) => normalizePermisoRefId(id)).filter(Boolean),
                acciones: next.acciones.map((id) => normalizePermisoRefId(id)).filter(Boolean),
            },
        }));
    };
    const seleccionarReglaJerarquiaPorSaActualizar = (endpointId: string, saId: string, catalogOverride?: Record<string, any>): void => {
        if (endpointId !== 'tenant-actualizar-global-reglas')
            return;
        if (actualizarReglasGlobalesSoloLectura())
            return;
        const match = findReglaJerarquiaPorSa(saId, catalogOverride);
        if (!match?.id)
            return;
        setFieldValue(endpointId, 'x-regla-id', match.id);
        applyRuleToForm(endpointId, match.id, catalogOverride);
    };
    const seleccionarReglaParametrizadaPorTenantActualizar = (endpointId: string, tenantId: string, catalogOverride?: Record<string, any>): void => {
        if (endpointId !== 'tenant-actualizar-global-reglas')
            return;
        const tg = String(tenantId || '').trim();
        if (!tg || isTenantSuperAdminScopeOption(tg))
            return;
        const saSel = String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
        const match = findReglaViewPorTenantGlobal(tg, saSel, catalogOverride);
        if (!match?.id)
            return;
        setFieldValue(endpointId, 'x-regla-id', match.id);
        applyRuleToForm(endpointId, match.id, catalogOverride);
    };
    const ensureReglaSeleccionadaParaVista = (endpointId: string): void => {
        if (endpointId !== 'tenant-actualizar-global-reglas' &&
            endpointId !== 'tenant-desactivar-global-reglas' &&
            endpointId !== 'tenant-eliminar-global-reglas')
            return;
        const tenantFiltro = endpointId === 'tenant-actualizar-global-reglas'
            ? resolveTenantGlobalParaReglasEndpoint(endpointId)
            : '';
        if (endpointId === 'tenant-actualizar-global-reglas') {
            if (!tenantFiltro)
                return;
            const currentRuleId = getFieldValue(endpointId, 'x-regla-id').trim();
            if (currentRuleId) {
                const rule = ruleCatalog[currentRuleId];
                const tid = resolveTenantGlobalIdFromRule(rule);
                if (tid && normTenantIdReglas(tid) === normTenantIdReglas(tenantFiltro))
                    return;
            }
            seleccionarReglaParametrizadaPorTenantActualizar(endpointId, tenantFiltro);
            return;
        }
        if (getFieldValue(endpointId, 'x-regla-id').trim())
            return;
        const firstRule = getReglasFiltradasPorTenant(endpointId)[0];
        if (!firstRule?.id)
            return;
        setFieldValue(endpointId, 'x-regla-id', firstRule.id);
    };
    const toggleCatalogItem = (endpointId: string, key: 'vistas' | 'acciones', id: string, checked: boolean) => {
        if (consultaReglasGlobalesRamaCorporativo(endpointId))
            return;
        if (checked && endpointId === 'perm-usuario-tenant-global') {
            const rule = resolveReglaTechoPermUsuario(endpointId);
            if (rule) {
                const getId = (value: unknown): string => String((value as {
                    _id?: string;
                    iud?: string;
                })?._id || (value as {
                    iud?: string;
                })?.iud || value || '').trim();
                const techoSet = new Set((key === 'vistas'
                    ? (Array.isArray(rule?.recurso) ? rule.recurso : [])
                    : (Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : [])).map((item) => getId(item)).filter(Boolean));
                if (!techoSet.has(id))
                    return;
            }
        }
        if (checked && key === 'vistas') {
            ensureReglaSeleccionadaParaVista(endpointId);
        }
        const current = getCatalogSelection(endpointId);
        // Quitar borra también el id guardado con otro formato (ObjectId vs iud): el check los da por iguales.
        const restantes = current[key].filter((sid) => sid !== id && !idsPermisoRefsCoinciden(sid, id));
        setCatalogSelectionFor(endpointId, { ...current, [key]: checked ? [...restantes, id] : restantes });
    };
    const setBulkAllFor = (endpointId: string, enabled: boolean) => {
        setBulkAllMode((prev) => ({ ...prev, [endpointId]: enabled }));
    };
    const toggleReglaPoliticaRuntime = (endpointId: string, politicaId: string, checked: boolean) => {
        setReglasPoliticasRuntimeSel((prev) => {
            // Quitar borra también el id guardado con otro formato (el check los da por iguales al mostrarlos).
            const actuales = (prev[endpointId] ?? []).filter((sid) => sid !== politicaId && !idsPermisoRefsCoinciden(sid, politicaId));
            return { ...prev, [endpointId]: checked ? [...actuales, politicaId] : actuales };
        });
    };
    const setDiosReglaTenantsSelFor = (endpointId: string, tenantIds: string[]) => {
        const { tenants: normalized, reducido, dominioComun } = normalizarTenantsSaMismoDominio(tenantIds, dominioPorSaMap);
        if (reducido) {
            toast.warning('Solo puedes elegir varios tenants SuperAdmin si comparten el mismo dominio. Se dejó el último seleccionado.');
        }
        setDiosReglaTenantsSel((prev) => ({ ...prev, [endpointId]: normalized }));
        setFieldValue(endpointId, 'tenantSuperAdmin', normalized[0] || '');
        if (dominioComun) {
            setFieldValue(endpointId, 'dominioTenatGlobales', dominioComun);
        }
        setDiosReglaUsuariosPorTenantSel((prev) => {
            const current = prev[endpointId] ?? {};
            const next: Record<string, string[]> = {};
            for (const id of normalized) {
                if (current[id]?.length)
                    next[id] = current[id];
            }
            return { ...prev, [endpointId]: next };
        });
    };
    const setDiosReglaUsuariosPorTenantFor = (endpointId: string, saId: string, userIds: string[]) => {
        setDiosReglaUsuariosPorTenantSel((prev) => ({
            ...prev,
            [endpointId]: { ...(prev[endpointId] ?? {}), [saId]: userIds },
        }));
    };
    const { validarAlcanceDiosRegla, actorEsTenantSuperAdmin, actorEsTenantGlobalScope, actorEsTenantCorporativoScope, getSelectedRuleCatalogKey, getExtraVistaIdsReglaPlantillaCrear, getCatalogoVistaIdsRelacionadas, getTenantGlobalOptionsForPermUsuario, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciasUsuariosSeleccionadosParaPermUsuario, getHerenciaGlobalOpcionesParaTG, getCorporativosDelTG, getCorporativoByHerencia, endpointExcluyeUsuariosSuperAdminEnTenantGlobal, collectUsuariosListaParaTenantGlobal, resolveReglaTechoPermUsuario, recortarSeleccionAlTechoRegla, resolverReglaParametrizadaParaTenantGlobal, getTenantCorporativoOptions, resolveActiveReglasEndpointId, resolveSaJerarquiaMetasVisibles, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar, getPermisosCatalog, resolverVistaDesdeRutasSeguridad, getPermisos, getAccionesPorVistaDesdeRegla } = crearSelectoresPermisosGobernanza(crearContextoDiferido({ buildDiosReglaSaMetasMap: () => buildDiosReglaSaMetasMap, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel: () => getDiosReglaUsuariosPorTenantSel, getFieldValue: () => getFieldValue, ruleCatalog: () => ruleCatalog, buildCatalogSelectionFromReglaGlobal: () => buildCatalogSelectionFromReglaGlobal, endpointEsReglasGlobalesTenant: () => endpointEsReglasGlobalesTenant, resolveTenantGlobalParaReglasEndpoint: () => resolveTenantGlobalParaReglasEndpoint, vistas: () => vistas, rutasJerarquia: () => rutasJerarquia, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getCatalogSelection: () => getCatalogSelection, tenantGlobales: () => tenantGlobales, herenciasUsuario: () => herenciasUsuario, herenciasExistentesPorTG: () => herenciasExistentesPorTG, heredaGlobalOptions: () => heredaGlobalOptions, heredaGlobalScopeById: () => heredaGlobalScopeById, usuariosDestinoSel: () => usuariosDestinoSel, tenantCorporativos: () => tenantCorporativos, resolveSaIdsEquivalentes: () => resolveSaIdsEquivalentes, endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, preferredActionId: () => preferredActionId, initialEndpointId: () => initialEndpointId, tenantSuperAdminsJerarquiaCounters: () => tenantSuperAdminsJerarquiaCounters, saFilterByEndpoint: () => saFilterByEndpoint, jerarquiaSaCounters: () => jerarquiaSaCounters, jerarquiaUsuariosRef: () => jerarquiaUsuariosRef, tenantGlobalSelects: () => tenantGlobalSelects, ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN: () => ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA: () => ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, tenantGlobalesOpcionesDesdeReglasPorSa: () => tenantGlobalesOpcionesDesdeReglasPorSa, saJerarquiaConCorporativo: () => saJerarquiaConCorporativo, getPermisosCatalogBase: () => getPermisosCatalogBase, saJerarquiaPosicion: () => saJerarquiaPosicion, permisoData: () => permisoData }));
    const applySuiteCatalogSelection = (endpointId: string, suiteId: string) => {
        setSuiteSelByEndpoint((prev) => ({ ...prev, [endpointId]: suiteId }));
        setExpandedModulos(new Set());
    };
    const aplicarUsuariosDesdeJerarquiaRef = (endpointId: string, tgId: string) => {
        const snap = jerarquiaUsuariosRef.current;
        const id = String(tgId || '').trim();
        if (!snap || !id)
            return;
        const lista = collectUsuariosListaParaTenantGlobal(snap, id, {
            globalesReglas: endpointExcluyeUsuariosSuperAdminEnTenantGlobal(endpointId),
        });
        setUsuariosDisponibles((prev) => ({ ...prev, [endpointId]: lista }));
        setUsuariosDestinoSel((prev) => ({
            ...prev,
            [endpointId]: (prev[endpointId] || []).filter((idSel) => lista.some((u) => u.id === idSel)),
        }));
    };
    const { cargarUsuariosParaEndpoint, aplicarHeredaYCatalogoPermUsuario, sincronizarContextoTenantGlobalPermUsuario, cargarHerenciasExistentesTG, cargarHerenciasPorUsuario, applyPermAdminTenantGlobalSelection, applyRuleToForm, clearEndpointModalForm } = crearFormulariosGobernanza(crearContextoDiferido({ endpointExcluyeUsuariosSuperAdminEnTenantGlobal: () => endpointExcluyeUsuariosSuperAdminEnTenantGlobal, jerarquiaUsuariosRef: () => jerarquiaUsuariosRef, collectUsuariosListaParaTenantGlobal: () => collectUsuariosListaParaTenantGlobal, setUsuariosDisponibles: () => setUsuariosDisponibles, setUsuariosDestinoSel: () => setUsuariosDestinoSel, setLoadingUsuarios: () => setLoadingUsuarios, setCatalogSelectionFor: () => setCatalogSelectionFor, recortarSeleccionAlTechoRegla: () => recortarSeleccionAlTechoRegla, setFieldValue: () => setFieldValue, pintarCatalogoDesdeHerenciaRow: () => pintarCatalogoDesdeHerenciaRow, resolverReglaParametrizadaParaTenantGlobal: () => resolverReglaParametrizadaParaTenantGlobal, pintarCatalogoDesdeReglaId: () => pintarCatalogoDesdeReglaId, setSuiteSelByEndpoint: () => setSuiteSelByEndpoint, setHerenciasExistentesPorTG: () => setHerenciasExistentesPorTG, herenciasPorUsuario: () => herenciasPorUsuario, setLoadingHerenciasPorUsuario: () => setLoadingHerenciasPorUsuario, setHerenciasPorUsuario: () => setHerenciasPorUsuario, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setPermisos: () => setPermisos, setBulkAllFor: () => setBulkAllFor, setSyncInfoByEndpoint: () => setSyncInfoByEndpoint, setHerenciaAsociadaOptionsByEndpoint: () => setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint: () => setHerenciaAsociadaDataByEndpoint, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, setTenantCorpErrorByEndpoint: () => setTenantCorpErrorByEndpoint, fetchTenantCorporativosByGlobal: () => fetchTenantCorporativosByGlobal, ruleCatalog: () => ruleCatalog, setRuleCatalog: () => setRuleCatalog, contextos: () => contextos, buildCatalogSelectionFromReglaGlobal: () => buildCatalogSelectionFromReglaGlobal, getPermisosCatalog: () => getPermisosCatalog, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule, cargarPoliticasRuntimeParaReglaActualizar: () => cargarPoliticasRuntimeParaReglaActualizar, setDeltaByEndpoint: () => setDeltaByEndpoint, loadDeltaForRule: () => loadDeltaForRule, setVistasDesactivarSeleccion: () => setVistasDesactivarSeleccion, setResult: () => setResult, setResultData: () => setResultData, setDiosReglaAccionesSeleccion: () => setDiosReglaAccionesSeleccion, setDiosReglaRecursosSeleccion: () => setDiosReglaRecursosSeleccion, setDiosReglaTenantsSel: () => setDiosReglaTenantsSel, setDiosReglaUsuariosPorTenantSel: () => setDiosReglaUsuariosPorTenantSel }));
    const pintarCatalogoDesdeHerenciaRow = (endpointId: string, h: any) => {
        const vistasIds = (Array.isArray(h?.vistas) ? h.vistas : [])
            .map((v: any) => String(v?._id || v?.iud || v || '').trim())
            .filter(Boolean);
        const accionesIds = (Array.isArray(h?.acciones) ? h.acciones : [])
            .map((a: any) => String(a?._id || a?.iud || a || '').trim())
            .filter(Boolean);
        setCatalogSelectionFor(endpointId, recortarSeleccionAlTechoRegla(endpointId, vistasIds, accionesIds));
    };
    const pintarCatalogoDesdeReglaId = (endpointId: string, reglaId: string) => {
        const rule = ruleCatalog[reglaId];
        if (!rule) {
            setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
            return;
        }
        const vistasIds = (Array.isArray(rule?.recurso) ? rule.recurso : [])
            .map((v: any) => String(v?._id || v?.iud || v || '').trim())
            .filter(Boolean);
        const accionesIds = (Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : [])
            .map((a: any) => String(a?._id || a?.iud || a || '').trim())
            .filter(Boolean);
        setCatalogSelectionFor(endpointId, { vistas: vistasIds, acciones: accionesIds });
    };
    const resolverReglaDiosParaSa = useCallback((saId: string): {
        regla: any | undefined;
        origen: 'propia' | 'padre' | 'ninguna';
    } => {
        const saKey = String(saId || '').trim();
        if (!saKey)
            return { regla: undefined, origen: 'ninguna' };
        const propia = findReglaPlataformaPorSuperAdmin(ruleCatalog, saKey);
        if (propia)
            return { regla: propia, origen: 'propia' };
        // Cadena raíz → SA elegido (ordenada por secuencia): se recorre del padre más cercano hacia la raíz.
        // El hijo toma la regla de un padre que sea tenant, nunca la del DIOS (la raíz sin codigoPadre ni ninguna
        // regla de plataforma): lo ya establecido por el DIOS no se hereda.
        const ascendentes = resolverCadenaAscSa(jerarquiaSaCounters, saKey)
            .filter((fila) => String(fila.tenantSuperAdminId || '').trim() !== saKey)
            .filter((fila) => Boolean(String(fila.codigoPadre || '').trim()))
            .reverse();
        for (const padre of ascendentes) {
            const reglaPadre = findReglaTenantNoPlataformaPorSuperAdmin(ruleCatalog, String(padre.tenantSuperAdminId || '').trim());
            if (reglaPadre)
                return { regla: reglaPadre, origen: 'padre' };
        }
        return { regla: undefined, origen: 'ninguna' };
    }, [ruleCatalog, jerarquiaSaCounters]);
    const aplicarReglaDiosParametrizadaAlFormulario = useCallback((endpointId: string, saId: string) => {
        const saKey = String(saId || '').trim();
        if (!saKey)
            return;
        const { regla } = resolverReglaDiosParaSa(saKey);
        if (!regla)
            return;
        const recIds = (Array.isArray(regla?.recurso) ? regla.recurso : [])
            .map((v: any) => gobernanzaEntityId(v))
            .filter(Boolean);
        const accIds = (Array.isArray(regla?.accionesUsu) ? regla.accionesUsu : [])
            .map((a: any) => gobernanzaEntityId(a))
            .filter(Boolean);
        if (recIds.length) {
            setDiosReglaRecursosSeleccion((prev) => ({ ...prev, [endpointId]: recIds }));
        }
        if (accIds.length) {
            setDiosReglaAccionesSeleccion((prev) => ({ ...prev, [endpointId]: accIds }));
        }
        const ctxRow = Array.isArray(regla?.contextoDefi) ? regla.contextoDefi[0] : null;
        const ctxId = String(ctxRow?._id || ctxRow || '').trim();
        if (ctxId) {
            setFieldValue(endpointId, 'contexto', ctxId);
        }
        const dominio = resolveDominioTenatPorSa(dominioPorSaMap, saKey);
        if (dominio) {
            setFieldValue(endpointId, 'dominioTenatGlobales', dominio);
        }
        const sp = resolverSecurityPlatformDesdeTenantSa(saKey, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []);
        setFieldValue(endpointId, 'securityPlatform', sp ? 'true' : 'false');
        const politicasIds = parsePoliticasRuntimeIdsFromRule(regla);
        if (politicasIds.length) {
            setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpointId]: politicasIds }));
        }
        void fetchPoliticasRuntimeCatalogo({})
            .then((rows) => setPoliticasRuntimeCatalog(rows))
            .catch(() => setPoliticasRuntimeCatalog([]));
    }, [dominioPorSaMap, resolverReglaDiosParaSa, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant]);
    const aplicarSecurityPlatformDesdeSaDiosRegla = useCallback((endpointId: string, saId: string) => {
        const saKey = String(saId || '').trim();
        if (!saKey)
            return;
        const sp = resolverSecurityPlatformDesdeTenantSa(saKey, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []);
        setFieldValue(endpointId, 'securityPlatform', sp ? 'true' : 'false');
    }, [tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant]);
    const limpiarActualizarReglasAlCambiarSa = (endpointId: string) => {
        setTenantFilterByEndpoint((prev) => {
            const next = { ...prev };
            delete next[endpointId];
            return next;
        });
        setFieldValue(endpointId, 'x-regla-id', '');
        setDeltaByEndpoint((prev) => {
            const next = { ...prev };
            delete next[endpointId];
            return next;
        });
        setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
        setPermisos(endpointId, [{ vistaId: '', accionId: [] }]);
        setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpointId]: [] }));
    };
    const { runHerenciaSyncCheck, applyHerenciaAsociadaSelection, fetchHerenciasAsociadasByTenantGlobal, refreshReglasCatalogoPorSaActualizar, fetchHerenciasConReglasParaTenant, fetchTenantGlobalesFromHerenciasJwt, fetchTenantCorporativosByGlobal, loadDeltaForRule } = crearHerenciasGobernanza(crearContextoDiferido({ getFieldValue: () => getFieldValue, tenantGlobalActor: () => tenantGlobalActor, getTenantGlobalOptions: () => getTenantGlobalOptions, setFieldValue: () => setFieldValue, setSyncRunningByEndpoint: () => setSyncRunningByEndpoint, setSyncInfoByEndpoint: () => setSyncInfoByEndpoint, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getPermisosCatalog: () => getPermisosCatalog, setCatalogSelectionFor: () => setCatalogSelectionFor, herenciaAsociadaDataByEndpoint: () => herenciaAsociadaDataByEndpoint, setPermisos: () => setPermisos, ruleCatalog: () => ruleCatalog, setHerenciaAsociadaOptionsByEndpoint: () => setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint: () => setHerenciaAsociadaDataByEndpoint, rutasJerarquia: () => rutasJerarquia, tenantGlobales: () => tenantGlobales, resolveTenantGlobalIdFromRule: () => resolveTenantGlobalIdFromRule, snapshotHerenciaPermisos: () => snapshotHerenciaPermisos, resolveSaIdCanonicoParaReglas: () => resolveSaIdCanonicoParaReglas, resolveSaIdsEquivalentes: () => resolveSaIdsEquivalentes, resolveRolSaReglasGlobales: () => resolveRolSaReglasGlobales, setRuleCatalog: () => setRuleCatalog, setReglas: () => setReglas, loadRuleCatalogParaAlcance: () => loadRuleCatalogParaAlcance, setTenantCorpLoadingByEndpoint: () => setTenantCorpLoadingByEndpoint, setTenantCorpErrorByEndpoint: () => setTenantCorpErrorByEndpoint, setTenantCorporativos: () => setTenantCorporativos, consultaReglasGlobalesRamaCorporativo: () => consultaReglasGlobalesRamaCorporativo, setLoadingDeltaByEndpoint: () => setLoadingDeltaByEndpoint, setDeltaByEndpoint: () => setDeltaByEndpoint, contextos: () => contextos, buildCatalogSelectionFromReglaGlobal: () => buildCatalogSelectionFromReglaGlobal }));
    const loadRuleCatalogParaAlcance = async (endpointId: string): Promise<Record<string, any>> => {
        // El valor del campo puede venir como objeto (opcion completa): se resuelve a su id, nunca a "[object Object]".
        const tgSel = gobernanzaEntityId(getFieldValue(endpointId, 'tenantGlobal'));
        const reglasParams: {
            tenantSuperTenant?: string;
            tenantGlobal?: string;
        } = {};
        if (isTenantSuperAdminScopeOption(tgSel)) {
            const saPicked = tgSel.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
            if (saPicked)
                reglasParams.tenantSuperTenant = toMongoIdQueryParam(saPicked);
        }
        else if (tgSel) {
            reglasParams.tenantGlobal = toMongoIdQueryParam(tgSel);
        }
        const res: any = await fetchReglasTenantCached(reglasParams);
        const rows = pickArray(res, ['data', 'reglas', 'items']);
        const rulesMap: Record<string, any> = {};
        rows.forEach((r: any) => {
            const rid = resolveReglaPublicId(r);
            const ridRaw = resolveReglaLegacyId(r);
            if (rid)
                rulesMap[rid] = r;
            if (ridRaw && ridRaw !== rid)
                rulesMap[ridRaw] = r;
        });
        return rulesMap;
    };
    const { sincronizarCatalogoReglasYHerencia, sincronizarJerarquiaReglasGlobalesCrear, aplicarDiffPoliticasPadre } = crearSincronizacionGobernanza(crearContextoDiferido({ getFieldValue: () => getFieldValue, actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, getTenantGlobalOptions: () => getTenantGlobalOptions, tenantGlobalActor: () => tenantGlobalActor, setFieldValue: () => setFieldValue, herenciaAsociadaDataByEndpoint: () => herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint: () => herenciaAsociadaOptionsByEndpoint, ruleCatalog: () => ruleCatalog, ruleCatalogPermisosDigest: () => ruleCatalogPermisosDigest, setReglasHerenciaSyncBusy: () => setReglasHerenciaSyncBusy, loadRuleCatalogParaAlcance: () => loadRuleCatalogParaAlcance, tenantGlobales: () => tenantGlobales, resolveRolSaReglasGlobales: () => resolveRolSaReglasGlobales, setRuleCatalog: () => setRuleCatalog, fetchHerenciasAsociadasByTenantGlobal: () => fetchHerenciasAsociadasByTenantGlobal, setReglasHerenciaSyncReport: () => setReglasHerenciaSyncReport, saJerarquiaPosicion: () => saJerarquiaPosicion, setCrearReglasJerarquiaSyncing: () => setCrearReglasJerarquiaSyncing, setDiffPadreData: () => setDiffPadreData, setDiffPoliticasSel: () => setDiffPoliticasSel, setDiffVistasSel: () => setDiffVistasSel, setShowDiffPadreModal: () => setShowDiffPadreModal, hydrateData: () => hydrateData, resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, loadDeltaForRule: () => loadDeltaForRule, diffPadreData: () => diffPadreData, diffPoliticasSel: () => diffPoliticasSel, diffVistasSel: () => diffVistasSel, setAplicandoDiffPadre: () => setAplicandoDiffPadre }));
    useGobernanzaRefrescarHerenciasTrasCargaEffect(crearContextoDiferido({ hydrateLoadingPrevRef: () => hydrateLoadingPrevRef, loadingData: () => loadingData, resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getFieldValue: () => getFieldValue, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, fetchHerenciasAsociadasByTenantGlobal: () => fetchHerenciasAsociadasByTenantGlobal }), [loadingData, endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id]);
    const getPermisosCatalogBase = (endpointId: string, ruleIdOverride?: string, deltaOverride?: any) => computePermisosCatalog({
        vistas, rutasJerarquia, diosRecursosJerarquiaFlat, acciones, ruleCatalog,
        deltaByEndpoint, loadingDeltaByEndpoint, herenciaAsociadaDataByEndpoint, herenciasUsuario, tenantGlobales,
        tenantGlobalActor, result,
        getFieldValue, actorEsTenantGlobalScope, actorEsTenantSuperAdmin,
        permiteReglaDiosEnActualizarReglasGlobales,
        getHeredaOptionsPermitidasPorTenantGlobal, getHerenciaGlobalOpcionesParaTG,
        resolveReglaTechoPermUsuario,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        consultaReglasGlobalesRamaCorporativo,
        findReglaTechoJerarquiaSa,
        getReglasFiltradasPorTenant,
        resolveSaParaReglasGlobalesEndpoint,
        resolveTenantGlobalIdFromRule,
        resolveTenantGlobalParaReglasEndpoint,
        saJerarquiaConCorporativo,
        scopeJwtSaAlcanceJerarquiaValidado,
    }, endpointId, ruleIdOverride, deltaOverride);
    const setPermisos = (endpointId: string, value: PermisoItem[]) => setPermisoData((prev) => ({ ...prev, [endpointId]: value }));
    const cargarPoliticasRuntimeParaReglaActualizar = (endpointId: string, rule: any) => {
        const idsFromRule = parsePoliticasRuntimeIdsFromRule(rule);
        void fetchPoliticasRuntimeCatalogo({})
            .then((rows) => {
            setPoliticasRuntimeCatalog(rows);
            if (idsFromRule.length) {
                setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpointId]: idsFromRule }));
            }
        })
            .catch(() => setPoliticasRuntimeCatalog([]));
    };
    useGobernanzaPoliticasRuntimeEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, getFieldValue: () => getFieldValue, ruleCatalog: () => ruleCatalog, setPoliticasRuntimeCatalog: () => setPoliticasRuntimeCatalog, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        formData['tenant-actualizar-global-reglas']?.['x-regla-id'],
        ruleCatalog,
    ]);
    useGobernanzaReglaPadreCrearEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, formData: () => formData, setCrearReglasJerarquiaSyncing: () => setCrearReglasJerarquiaSyncing, tenantGlobales: () => tenantGlobales, tenantGlobalActor: () => tenantGlobalActor, permiteReglaDiosEnActualizarReglasGlobales: () => permiteReglaDiosEnActualizarReglasGlobales, setRuleCatalog: () => setRuleCatalog }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        formData['tenant-crear-global-reglas']?.tenantGlobal,
        tenantGlobales,
        tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalActor?.rol,
        tenantGlobalActor?.jwtTienePoliticaHerenciaRutas,
        jerarquiaSaCounters.length,
        tenantSuperAdminsJerarquiaCounters.length,
    ]);
    useGobernanzaHerenciaReglaCrearEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, formData: () => formData, setPoliticasRuntimeCatalog: () => setPoliticasRuntimeCatalog, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel, tenantGlobales: () => tenantGlobales, tenantGlobalActor: () => tenantGlobalActor, ruleCatalog: () => ruleCatalog, resolveTenantGlobalIdFromRule: () => resolveTenantGlobalIdFromRule, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule, politicaRuntimeId: () => politicaRuntimeId }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        formData['tenant-crear-global-reglas']?.tenantGlobal,
        tenantGlobales,
        tenantGlobalActor?.tenantSuperAdminId,
        ruleCatalog,
    ]);
    useGobernanzaPreseleccionReglaEndpointEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, ruleCatalog: () => ruleCatalog, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        ruleCatalog,
        tenantGlobalActor?.tenantSuperAdminId,
    ]);
    useGobernanzaScopeActualizarReglasEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, tenantGlobalActor: () => tenantGlobalActor, saFilterByEndpoint: () => saFilterByEndpoint, resolveSaIdCanonicoParaReglas: () => resolveSaIdCanonicoParaReglas, setSaFilterByEndpoint: () => setSaFilterByEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        tenantGlobalActor?.tenantSuperAdminId,
        tenantSuperAdminsJerarquiaCounters.length,
        jerarquiaSaCounters.length,
        saFilterByEndpoint,
    ]);
    useGobernanzaActualizarReglasPorSaEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, saFilterByEndpoint: () => saFilterByEndpoint, tenantGlobalActor: () => tenantGlobalActor, refreshReglasCatalogoPorSaActualizar: () => refreshReglasCatalogoPorSaActualizar, ruleCatalogRef: () => ruleCatalogRef, actualizarReglasGlobalesSoloLectura: () => actualizarReglasGlobalesSoloLectura, seleccionarReglaJerarquiaPorSaActualizar: () => seleccionarReglaJerarquiaPorSaActualizar, tenantFilterByEndpoint: () => tenantFilterByEndpoint, ensureReglaSeleccionadaParaVista: () => ensureReglaSeleccionadaParaVista, getTenantGlobalesOpcionesPorSaActualizar: () => getTenantGlobalesOpcionesPorSaActualizar, setTenantFilterByEndpoint: () => setTenantFilterByEndpoint, seleccionarReglaParametrizadaPorTenantActualizar: () => seleccionarReglaParametrizadaPorTenantActualizar, aplicarUsuariosDesdeJerarquiaRef: () => aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint: () => cargarUsuariosParaEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        saFilterByEndpoint,
        tenantFilterByEndpoint,
        tenantGlobales.length,
        tenantSuperAdminsJerarquiaCounters.length,
        jerarquiaSaCounters.length,
        loadingData,
        reglas.length,
        contextos.length,
        tenantGlobalActor?.rol,
        tenantGlobalActor?.tenantSuperAdminId,
        // ruleCatalog excluido: loadDeltaForRule lo actualiza y generaría loop infinito.
    ]);
    useGobernanzaFiltroTenantReglasEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, resolveTenantGlobalParaReglasEndpoint: () => resolveTenantGlobalParaReglasEndpoint, ensureReglaSeleccionadaParaVista: () => ensureReglaSeleccionadaParaVista }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        reglas.length,
        tenantFilterByEndpoint,
        saFilterByEndpoint,
        contextos.length,
        ruleCatalog,
    ]);
    useGobernanzaRecorteCatalogoReglasEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, setDiosReglaTenantsSelFor: () => setDiosReglaTenantsSelFor, getFieldValue: () => getFieldValue, setFieldValue: () => setFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla: () => aplicarSecurityPlatformDesdeSaDiosRegla, dominioPorSaMap: () => dominioPorSaMap }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        tenantGlobalActor?.tenantSuperAdminId,
        dominioPorSaMap,
        aplicarSecurityPlatformDesdeSaDiosRegla,
    ]);
    useGobernanzaSuiteSeleccionadaEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla: () => aplicarSecurityPlatformDesdeSaDiosRegla }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        tenantSuperAdminsJerarquiaCounters,
        tenantGlobalSelects.nvlGeneracionTenant,
        tenantGlobalActor?.tenantSuperAdminId,
        aplicarSecurityPlatformDesdeSaDiosRegla,
    ]);
    useGobernanzaSeleccionVistasCrearEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, dominioPorSaMap: () => dominioPorSaMap, setFieldValue: () => setFieldValue }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        dominioPorSaMap,
        tenantGlobalActor?.tenantSuperAdminId,
    ]);
    useGobernanzaSeleccionAccionesCrearEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, resolverReglaDiosParaSa: () => resolverReglaDiosParaSa, getDiosReglaUsuariosPorTenantSel: () => getDiosReglaUsuariosPorTenantSel, reglaDiosAplicadaRef: () => reglaDiosAplicadaRef, aplicarReglaDiosParametrizadaAlFormulario: () => aplicarReglaDiosParametrizadaAlFormulario }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        diosReglaUsuariosPorTenantSel,
        tenantGlobalActor?.tenantSuperAdminId,
        resolverReglaDiosParaSa,
        aplicarReglaDiosParametrizadaAlFormulario,
    ]);
    useGobernanzaPrefillReglasTenantEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, resolveSaParaReglasGlobalesEndpoint: () => resolveSaParaReglasGlobalesEndpoint, getDiosReglaUsuariosPorTenantSel: () => getDiosReglaUsuariosPorTenantSel, ruleCatalog: () => ruleCatalog, reglaUsuarioAplicadaRef: () => reglaUsuarioAplicadaRef, setFieldValue: () => setFieldValue, setCatalogSelectionFor: () => setCatalogSelectionFor, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaUsuariosPorTenantSel,
        ruleCatalog,
    ]);
    useGobernanzaAccionesDiosInicialesEffect(crearContextoDiferido({ acciones: () => acciones, setDiosReglaAccionesSeleccion: () => setDiosReglaAccionesSeleccion }), [acciones]);
    useGobernanzaRecursosDiosInicialesEffect(crearContextoDiferido({ diosRecursosJerarquiaFlat: () => diosRecursosJerarquiaFlat, vistas: () => vistas, rutasJerarquia: () => rutasJerarquia, setDiosReglaRecursosSeleccion: () => setDiosReglaRecursosSeleccion }), [vistas, rutasJerarquia, diosRecursosJerarquiaFlat]);
    useGobernanzaPrefillReglaDiosEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, loadingData: () => loadingData, tenantGlobalSelectsLoaded: () => tenantGlobalSelectsLoaded, tenantUpdateTargets: () => tenantUpdateTargets, hydrateData: () => hydrateData, tenantSuperAdminsJerarquiaCounters: () => tenantSuperAdminsJerarquiaCounters, tenantGlobales: () => tenantGlobales }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        singleFormInline,
        availableEndpoints[0]?.id,
        tenantGlobales.length,
        tenantSuperAdminsJerarquiaCounters.length,
        loadingData,
        tenantGlobalSelectsLoaded,
        tenantUpdateTargets.length,
    ]);
    useGobernanzaPrefillFormularioInlineEffect(crearContextoDiferido({ useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, isHerenciaAdminPrecargaEndpoint: () => isHerenciaAdminPrecargaEndpoint, loadingData: () => loadingData, tenantGlobalSelectsLoaded: () => tenantGlobalSelectsLoaded, tenantUpdateTargets: () => tenantUpdateTargets, tenantGlobales: () => tenantGlobales, herenciasUsuario: () => herenciasUsuario, hydrateData: () => hydrateData }), [
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint,
        tenantGlobalSelectsLoaded,
        tenantUpdateTargets.length,
        loadingData,
        tenantGlobales.length,
        herenciasUsuario.length,
    ]);
    useGobernanzaPrecargaHerenciaAdminEffect(crearContextoDiferido({ resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint: () => isHerenciaAdminPrecargaEndpoint, loadingData: () => loadingData, tenantGlobales: () => tenantGlobales, fetchTenantGlobalesFromHerenciasJwt: () => fetchTenantGlobalesFromHerenciasJwt, setTenantGlobales: () => setTenantGlobales, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setFieldValue: () => setFieldValue, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        loadingData,
        tenantGlobales.length,
    ]);
    useGobernanzaRestaurarHerenciaAdminEffect(crearContextoDiferido({ resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint: () => isHerenciaAdminPrecargaEndpoint, loadingData: () => loadingData, getFieldValue: () => getFieldValue, getTenantGlobalOptions: () => getTenantGlobalOptions, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, setFieldValue: () => setFieldValue, setHerenciaAsociadaOptionsByEndpoint: () => setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint: () => setHerenciaAsociadaDataByEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        loadingData,
        tenantGlobales.length,
        tenantSuperAdminsJerarquiaCounters.length,
        jerarquiaSaCounters.length,
        herenciasUsuario.length,
        tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalActor?.tenantGlobalId,
        tenantGlobalActor?.tenantCorporativoId,
        tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters,
    ]);
    useGobernanzaActualizarHerenciaAdminEffect(crearContextoDiferido({ loadingData: () => loadingData, resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getFieldValue: () => getFieldValue, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant }), [ruleCatalogPermisosDigest, loadingData, endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id]);
    useGobernanzaVisibilidadHerenciaAdminEffect(crearContextoDiferido({ loadingData: () => loadingData, resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, formDataRef: () => formDataRef, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, fetchHerenciasAsociadasByTenantGlobal: () => fetchHerenciasAsociadasByTenantGlobal }), [loadingData, endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id]);
    useGobernanzaPrecargaPermisoUsuarioEffect(crearContextoDiferido({ endpointModal: () => endpointModal, actorEsTenantGlobalScope: () => actorEsTenantGlobalScope, tenantGlobalActor: () => tenantGlobalActor, getCorporativosDelTG: () => getCorporativosDelTG, fetchTenantCorporativosByGlobal: () => fetchTenantCorporativosByGlobal, getHerenciaGlobalOpcionesParaTG: () => getHerenciaGlobalOpcionesParaTG, getFieldValue: () => getFieldValue, setFieldValue: () => setFieldValue }), [
        endpointModal,
        tenantGlobalActor?.tenantGlobalId,
        herenciasUsuario.length,
        tenantCorporativos.length,
    ]);
    useGobernanzaSincronizarHerenciaAdminEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, resolveTenantGlobalParaReglasEndpoint: () => resolveTenantGlobalParaReglasEndpoint, formData: () => formData, aplicarUsuariosDesdeJerarquiaRef: () => aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint: () => cargarUsuariosParaEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        formData['tenant-crear-global-reglas']?.tenantGlobal,
        tenantFilterByEndpoint['tenant-actualizar-global-reglas'],
    ]);
    useGobernanzaSeleccionHerenciaUsuarioEffect(crearContextoDiferido({ getFieldValue: () => getFieldValue, actorEsTenantGlobalScope: () => actorEsTenantGlobalScope, tenantGlobalActor: () => tenantGlobalActor, setFieldValue: () => setFieldValue, cargarUsuariosParaEndpoint: () => cargarUsuariosParaEndpoint, getHeredaOptionsPermitidasPorTenantGlobal: () => getHeredaOptionsPermitidasPorTenantGlobal, actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, tenantGlobales: () => tenantGlobales, sincronizarContextoTenantGlobalPermUsuario: () => sincronizarContextoTenantGlobalPermUsuario }), [
        heredaGlobalOptions.length,
        herenciasUsuario.length,
        tenantGlobales.length,
        tenantGlobalActor?.tenantSuperAdminId,
        Object.keys(ruleCatalog || {}).length,
    ]);
    useGobernanzaScopePermisoUsuarioEffect(crearContextoDiferido({ actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, endpointModal: () => endpointModal, formData: () => formData, herenciasExistentesPorTG: () => herenciasExistentesPorTG, usuariosDestinoSel: () => usuariosDestinoSel, setFieldValue: () => setFieldValue, setCatalogSelectionFor: () => setCatalogSelectionFor, getPermisosCatalog: () => getPermisosCatalog }), [
        herenciasExistentesPorTG,
        usuariosDestinoSel,
        endpointModal?.id,
        tenantGlobalActor?.tenantSuperAdminId,
        Object.keys(ruleCatalog || {}).length,
    ]);
    useGobernanzaCatalogoPermisoUsuarioEffect(crearContextoDiferido({ actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, endpointModal: () => endpointModal, formData: () => formData, usuariosDestinoSel: () => usuariosDestinoSel, getHerenciasUsuariosSeleccionadosParaPermUsuario: () => getHerenciasUsuariosSeleccionadosParaPermUsuario, getFieldValue: () => getFieldValue, setFieldValue: () => setFieldValue, herenciasUsuario: () => herenciasUsuario, herenciasExistentesPorTG: () => herenciasExistentesPorTG, setCatalogSelectionFor: () => setCatalogSelectionFor }), [
        endpointModal?.id,
        formData['perm-usuario-tenant-global']?.tenantGlobalScope,
        usuariosDestinoSel,
        herenciasUsuario.length,
        herenciasExistentesPorTG,
    ]);
    const runEndpointSinGuardia = async (endpoint: EndpointSpec, opts?: RunEndpointOpts) => runEndpointLogic(endpoint, {
        diosReglaAccionesSeleccion, diosReglaRecursosSeleccion, dominioPorSaMap,
        reglas, ruleCatalog, running, suiteSelByEndpoint, tenantGlobalActor, tenantGlobalSelects,
        tenantSuperAdminsJerarquiaCounters, usuariosDestinoSel,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, herenciaAsociadaOptionsByEndpoint,
        rutasJerarquia, saJerarquiaConCorporativo, vistasDesactivarSeleccion,
        setResult, setResultData, setRunning, setFieldValue, setReglasPoliticasRuntimeSel,
        setVistasDesactivarSeleccion,
        actorEsTenantGlobalScope, actorEsTenantSuperAdmin, actualizarReglasGlobalesSoloLectura,
        appendPoliticasRuntimeIdsToBody, aplicarSecurityPlatformDesdeSaDiosRegla,
        buildDiosReglaSaMetasMap, findReglaTechoJerarquiaSa, getBulkAllMode,
        getCatalogSelection, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel,
        getFieldValue, getPermisos, getPermisosCatalog, hydrateData, recortarSeleccionAlTechoRegla,
        reglaSinTenantGlobalMaterializado, resolveReglaTechoPermUsuario,
        resolveSaParaReglasGlobalesEndpoint, resolveDominioTenatPorSa,
        resolveTenantGlobalIdFromRule, resolveTenantGlobalParaReglasEndpoint,
        validarAlcanceDiosRegla,
    }, opts);
    const runEndpoint = conGuardiaRedireccion(runEndpointSinGuardia);
    const seleccionarTodasVistasDesactivar = (endpointId: string, ids: string[]) => {
        setVistasDesactivarSeleccion((prev) => ({ ...prev, [endpointId]: ids }));
    };
    return {
        lockedSection,
        syncRouteWithEndpoint,
        onRouteEndpointClear,
        cardDesignQueryParam,
        enableCardDesignEditor,
        operacionesHub,
        singleFormInline,
        RULES_ENDPOINT_IDS,
        DIOS_REGLAS_ENDPOINT_IDS,
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA,
        effectiveOperacionesHub,
        isRulesMode,
        compactShell,
        activeSection,
        setActiveSection,
        endpointModal,
        setEndpointModal,
        cardDesignById,
        updateCardDesignForEndpoint,
        endpointSearch,
        setEndpointSearch,
        reglasSearch,
        setReglasSearch,
        vistaSearchByEndpoint,
        setVistaSearchByEndpoint,
        reglasTenantFilter,
        setReglasTenantFilter,
        loadingData,
        realtimeSyncing,
        realtimeConnected,
        running,
        result,
        resultData,
        tenantGlobales,
        tenantSuperAdminsJerarquiaCounters,
        jerarquiaSaCounters,
        diffPadreData,
        showDiffPadreModal,
        setShowDiffPadreModal,
        diffPoliticasSel,
        setDiffPoliticasSel,
        diffVistasSel,
        setDiffVistasSel,
        aplicandoDiffPadre,
        vistas,
        acciones,
        reglas,
        contextos,
        ruleCatalog,
        dominioPorSaMap,
        diosReglaAccionesSeleccion,
        setDiosReglaAccionesSeleccion,
        diosReglaRecursosSeleccion,
        setDiosReglaRecursosSeleccion,
        politicasRuntimeCatalog,
        setReglasPoliticasRuntimeSel,
        bulkAllMode,
        tenantGlobalSelects,
        tenantActualizarPrefillLoading,
        tenantActualizarLoadedIdRef,
        tenantActualizarLabelsRef,
        tenantGlobalActor,
        tenantCorpLoadingByEndpoint,
        tenantCorpErrorByEndpoint,
        herenciasUsuario,
        herenciasExistentesPorTG,
        herenciasPorUsuario,
        loadingHerenciasPorUsuario,
        herenciaAsociadaOptionsByEndpoint,
        setHerenciaAsociadaOptionsByEndpoint,
        herenciaAsociadaDataByEndpoint,
        setHerenciaAsociadaDataByEndpoint,
        vistasDesactivarSeleccion,
        setVistasDesactivarSeleccion,
        syncInfoByEndpoint,
        setSyncInfoByEndpoint,
        syncRunningByEndpoint,
        herenciaDetalle,
        setHerenciaDetalle,
        reglasHerenciaSyncReport,
        setReglasHerenciaSyncReport,
        reglasHerenciaSyncBusy,
        crearReglasJerarquiaSyncing,
        setCrearReglasJerarquiaSyncing,
        rutasJerarquia,
        diosRecursosJerarquiaTree,
        diosRecursosJerarquiaFlat,
        diosRecursosJerarquiaLoading,
        diosRecursosByFormId,
        suiteSelByEndpoint,
        setSuiteSelByEndpoint,
        expandedModulos,
        setExpandedModulos,
        usuariosDestinoSel,
        setUsuariosDestinoSel,
        usuariosDisponibles,
        loadingUsuarios,
        catalogSeedRunning,
        catalogItems,
        catalogItemsLoaded,
        deltaByEndpoint,
        setDeltaByEndpoint,
        loadingDeltaByEndpoint,
        tenantFilterByEndpoint,
        setTenantFilterByEndpoint,
        saFilterByEndpoint,
        setSaFilterByEndpoint,
        handleCatalogSeedDefaults,
        tenantUpdateTargets,
        endpointDisponibleParaScope,
        diosReglasDisponibleModal,
        modoSoloLecturaReglasDios,
        diosReglaAlcanceFormularioEditable,
        puedeMostrarToolbarSincronizarDios,
        getFieldValue,
        permiteReglaDiosEnActualizarReglasGlobales,
        actualizarReglasGlobalesSoloLectura,
        consultaReglasGlobalesRamaCorporativo,
        getCatalogSelection,
        resolveTenantGlobalParaReglasEndpoint,
        endpointEsReglasGlobalesTenant,
        getReglasFiltradasPorTenant,
        resolveSaIdCanonicoParaReglas,
        reglaSinTenantGlobalMaterializado,
        findReglaJerarquiaPorSa,
        getBulkAllMode,
        politicaRuntimeId,
        politicaRuntimeLabel,
        getReglasPoliticasRuntimeSel,
        getDiosReglaTenantsSel,
        getDiosReglaUsuariosPorTenantSel,
        buildDiosReglaSaMetasMap,
        esJwtSoloTenantSuperAdmin,
        saJerarquiaTieneCorporativoEnCountersEfectivo,
        saJerarquiaConCorporativo,
        saJerarquiaPosicion,
        saJerarquiaPosicionDropdown,
        padreTotalVistas,
        saPuedeSincronizarJerarquia,
        scopeJwtSaAlcanceJerarquiaValidado,
        diosReglaDiosExecuteDisabledReason,
        diosReglaDiosExecuteButtonClassName,
        availableEndpoints,
        sectionCounts,
        endpointsBySection,
        endpointNavItems,
        designRouteEndpoint,
        gobernanzaCapabilityContext,
        inlineModuloResolved,
        useModuloInlineFlow,
        esModuloPoliticaBypass,
        esModuloPoliticasRuntime,
        esModuloPoliticaEspecial,
        inlineModuloMenu,
        resolveAccionMenuDesdeEndpointTab,
        resolveEndpointInlineDesdeMenu,
        esFormularioHojaPublicado,
        inlineModuloValidacion,
        inlineModuloEndpointIds,
        clearDesignRoute,
        lastOpenedRouteEndpointRef,
        sincronizarReglasPermUsuarioTenantGlobal,
        hydrateData,
        setFieldValue,
        setCatalogSelectionFor,
        seleccionarReglaJerarquiaPorSaActualizar,
        seleccionarReglaParametrizadaPorTenantActualizar,
        toggleCatalogItem,
        setBulkAllFor,
        toggleReglaPoliticaRuntime,
        setDiosReglaTenantsSelFor,
        setDiosReglaUsuariosPorTenantFor,
        actorEsTenantSuperAdmin,
        actorEsTenantGlobalScope,
        actorEsTenantCorporativoScope,
        getSelectedRuleCatalogKey,
        getExtraVistaIdsReglaPlantillaCrear,
        getCatalogoVistaIdsRelacionadas,
        getTenantGlobalOptionsForPermUsuario,
        getHeredaOptionsPermitidasPorTenantGlobal,
        getHerenciasUsuariosSeleccionadosParaPermUsuario,
        getHerenciaGlobalOpcionesParaTG,
        getCorporativosDelTG,
        getCorporativoByHerencia,
        getTenantCorporativoOptions,
        resolveActiveReglasEndpointId,
        resolveSaJerarquiaMetasVisibles,
        getTenantGlobalOptions,
        getTenantGlobalesOpcionesPorSaActualizar,
        getPermisosCatalog,
        resolverVistaDesdeRutasSeguridad,
        getPermisos,
        getAccionesPorVistaDesdeRegla,
        applySuiteCatalogSelection,
        aplicarUsuariosDesdeJerarquiaRef,
        cargarUsuariosParaEndpoint,
        sincronizarContextoTenantGlobalPermUsuario,
        cargarHerenciasPorUsuario,
        applyPermAdminTenantGlobalSelection,
        applyRuleToForm,
        clearEndpointModalForm,
        limpiarActualizarReglasAlCambiarSa,
        runHerenciaSyncCheck,
        applyHerenciaAsociadaSelection,
        fetchHerenciasAsociadasByTenantGlobal,
        refreshReglasCatalogoPorSaActualizar,
        fetchHerenciasConReglasParaTenant,
        fetchTenantCorporativosByGlobal,
        sincronizarCatalogoReglasYHerencia,
        setPermisos,
        runEndpoint,
        sincronizarJerarquiaReglasGlobalesCrear,
        aplicarDiffPoliticasPadre,
        seleccionarTodasVistasDesactivar,
    };
}
