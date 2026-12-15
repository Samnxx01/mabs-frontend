import { GOBERNANZA_MODULO_PERMISOS,GOBERNANZA_MODULO_POLITICA_BYPASS,GOBERNANZA_MODULO_POLITICAS_RUNTIME,GOBERNANZA_MODULO_REGLAS,GOBERNANZA_MODULO_TENANT,gobernanzaModuloOperativoStub,type GobernanzaModuloConfig } from "@/app/config/gobernanza/support/gobernanzaModuloConfig";
import { getGobernanzaModuloCatalogoLocal } from "@/app/config/gobernanza/support/gobernanzaModulosCatalog";
import type { GobernanzaParametrizacionUiSets } from '@/app/config/gobernanza/support/gobernanzaParametrizacionUi';
import { useParametrosGobernanzaModuloMenu } from "@/app/hooks/gobernanza/support/useParametrosGobernanzaModuloMenu";
import { normalizarGobernanzaMenuPath,resolverGobernanzaEndpointId } from "@/app/services/gobernanza/support/gobernanzaActionIds";
import { type GobernanzaCapabilityContext } from "@/app/services/gobernanza/support/gobernanzaEndpointCapabilities";
import { ENDPOINTS_BY_ID } from "@/app/services/gobernanza/support/gobernanzaEndpointCatalog";
import { validarGobernanzaModuloInline } from "@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard";
import { endpointSpecOperativoDesdeCatalogo } from "@/app/services/gobernanza/support/gobernanzaModuloMenuMappers";
import { ENDPOINTS } from "@/app/services/gobernanza/support/parametrosGobernanzaEndpoints";
import type { EndpointSection,EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useCallback,useMemo,useRef } from "react";
import type { SetURLSearchParams } from 'react-router-dom';

export function useGobernanzaNavegacion(context: {
  preferredActionId: string | null;
  allowedEndpointIds: string[] | undefined;
  mode: "full" | "rules" | "superAdmin" | "superAdminRules";
  RULES_ENDPOINT_IDS: Set<string>;
  SUPERADMIN_RULES_ENDPOINT_IDS: Set<string>;
  HIDDEN_ENDPOINT_IDS: Set<string>;
  parametrizacionUiSets: GobernanzaParametrizacionUiSets;
  tenantGlobalActor: { rol?: string; tenantGlobalId?: string | null; tenantSuperAdminId?: string | null; tenantCorporativoId?: string | null; jwtTienePoliticaHerenciaRutas?: boolean; saJerarquiaTieneCorporativoEnCounters?: boolean; corporativoJerarquiaAutoId?: string | null; corporativoIdsJerarquia?: string[]; tipoTenantAutoId?: string | null; };
  activeSection: EndpointSection;
  endpointSearch: string;
  visibleTenantPrimaryForms: EndpointSpec[];
  searchParams: URLSearchParams;
  cardDesignQueryParam: string;
  saJerarquiaTieneCorporativoEnCountersEfectivo: boolean | undefined;
  saJerarquiaConCorporativo: boolean;
  inlineModuloConfigProp: GobernanzaModuloConfig | null;
  inlineModuloSlug: string | undefined;
  lockedSection: EndpointSection | null;
  isRulesMode: boolean;
  resolvedMenuPath: string | null;
  effectiveOperacionesHub: boolean;
  effectiveTipoSection: string;
  setSearchParams: SetURLSearchParams;
}) {
  const { preferredActionId, allowedEndpointIds, mode, RULES_ENDPOINT_IDS, SUPERADMIN_RULES_ENDPOINT_IDS, HIDDEN_ENDPOINT_IDS, parametrizacionUiSets, tenantGlobalActor, activeSection, endpointSearch, visibleTenantPrimaryForms, searchParams, cardDesignQueryParam, saJerarquiaTieneCorporativoEnCountersEfectivo, saJerarquiaConCorporativo, inlineModuloConfigProp, inlineModuloSlug, lockedSection, isRulesMode, resolvedMenuPath, effectiveOperacionesHub, effectiveTipoSection, setSearchParams } = context;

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
  return { availableEndpoints, sectionCounts, endpointsBySection, endpointNavItems, designRouteEndpoint, gobernanzaCapabilityContext, inlineModuloResolved, useModuloInlineFlow, esModuloPoliticaBypass, esModuloPoliticasRuntime, esModuloPoliticaEspecial, inlineModuloMenu, resolveAccionMenuDesdeEndpointTab, resolveEndpointInlineDesdeMenu, esFormularioHojaPublicado, inlineModuloValidacion, inlineModuloEndpointIds, clearDesignRoute, lastOpenedRouteEndpointRef };
}
