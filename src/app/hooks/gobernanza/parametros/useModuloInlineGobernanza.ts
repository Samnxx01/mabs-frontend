import { GOBERNANZA_MODULO_PERMISOS, GOBERNANZA_MODULO_POLITICA_BYPASS, GOBERNANZA_MODULO_POLITICAS_RUNTIME, GOBERNANZA_MODULO_REGLAS, GOBERNANZA_MODULO_TENANT, gobernanzaModuloOperativoStub, type GobernanzaModuloConfig } from "@/app/config/gobernanza/support/gobernanzaModuloConfig";
import { getGobernanzaModuloCatalogoLocal } from "@/app/config/gobernanza/support/gobernanzaModulosCatalog";
import { useParametrosGobernanzaModuloMenu } from "@/app/hooks/gobernanza/support/useParametrosGobernanzaModuloMenu";
import { normalizarGobernanzaMenuPath, resolverGobernanzaEndpointId } from "@/app/services/gobernanza/support/gobernanzaActionIds";
import { ENDPOINTS_BY_ID } from "@/app/services/gobernanza/support/gobernanzaEndpointCatalog";
import { validarGobernanzaModuloInline } from "@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard";
import { endpointSpecOperativoDesdeCatalogo } from "@/app/services/gobernanza/support/gobernanzaModuloMenuMappers";
import type { EndpointSpec, ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useCallback, useMemo } from "react";
import type { useVistaGobernanzaDerivada } from './useVistaGobernanzaDerivada';
import type { useEstadoPantallaGobernanza } from './useEstadoPantallaGobernanza';

type Opciones = Pick<ReturnType<typeof useVistaGobernanzaDerivada>, 'isRulesMode' | 'resolvedMenuPath' | 'preferredActionId' | 'effectiveOperacionesHub' | 'effectiveTipoSection'>
  & Pick<ReturnType<typeof useEstadoPantallaGobernanza>, 'activeSection'>
  & {
  inlineModuloConfigProp: ParametrosGobernanzaProps['inlineModuloConfig'];
  inlineModuloSlug: ParametrosGobernanzaProps['inlineModuloSlug'];
  mode: NonNullable<ParametrosGobernanzaProps['mode']>;
  allowedEndpointIds: ParametrosGobernanzaProps['allowedEndpointIds'];
  lockedSection: ParametrosGobernanzaProps['lockedSection'];
};

/** Módulo operativo embebido: configuración, menú de acciones y validación. */
export function useModuloInlineGobernanza(opciones: Opciones) {
    const {
        inlineModuloConfigProp, inlineModuloSlug, mode, allowedEndpointIds, lockedSection, isRulesMode,
        activeSection, resolvedMenuPath, preferredActionId, effectiveOperacionesHub, effectiveTipoSection,
    } = opciones;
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
    return {
        inlineModuloResolved, useModuloInlineFlow, esModuloPoliticaBypass, esModuloPoliticasRuntime,
        esModuloPoliticaEspecial, inlineModuloMenu, resolveAccionMenuDesdeEndpointTab,
        resolveEndpointInlineDesdeMenu, esFormularioHojaPublicado, inlineModuloValidacion,
        inlineModuloEndpointIds,
    };
}
