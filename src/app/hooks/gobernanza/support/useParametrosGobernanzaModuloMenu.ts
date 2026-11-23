import { normalizeGobernanzaModuloSlug } from '@/app/config/gobernanza/support/gobernanzaModulosCatalog';
import { GOBERNANZA_TIPO_SECTION_REGLAS_TG, GOBERNANZA_TIPO_SECTION_TENANT_GLOBAL } from '@/app/config/gobernanza/support/gobernanzaTipoSectionConstants';
import { useGobernanzaModuloMenu } from '@/app/hooks/gobernanza/support/useGobernanzaModuloMenu';
import { resolverMenuPathHubOperaciones } from '@/app/services/gobernanza/support/gobernanzaActionIds';
import { getParametrosGobernanzaMenuParametrizacion, mergeParametrizacionConModuloApi, resolvePanelCopy, type ParametrosGobernanzaModuloMenuParametrizacion, } from '@/app/services/gobernanza/support/parametrosGobernanzaModuloMenu';
import { useMemo } from 'react';
const GOBERNANZA_SECTION_GLOBAL = 'gobernanza-global';
export type UseParametrosGobernanzaModuloMenuOptions = {
    moduloSlug: string | null | undefined;
    menuPath?: string | null;
    /** Sobrescribe campos de parametrización local (p. ej. desde inlineModuloConfig). */
    parametrizacionOverride?: Partial<ParametrosGobernanzaModuloMenuParametrizacion> | null;
    syncDefaultAction?: boolean;
    enabled?: boolean;
    preferredActionId?: string | null;
    operacionesHub?: boolean;
    /** Filtra menú por gobernanzaModuloTipos.section (p. ej. gobernanza). */
    tipoSection?: string | null;
    /** Endpoints permitidos por el contexto (evita mezclar formularios SA/DIOS con TG). */
    allowedEndpointIds?: string[];
};
/**
 * Menú del flujo inline de ParametrosGobernanza: parametrización local + datos API.
 */
export function useParametrosGobernanzaModuloMenu({ moduloSlug, menuPath = null, parametrizacionOverride, syncDefaultAction, enabled = true, preferredActionId = null, operacionesHub = false, tipoSection = null, allowedEndpointIds, }: UseParametrosGobernanzaModuloMenuOptions) {
    const slug = moduloSlug ? normalizeGobernanzaModuloSlug(String(moduloSlug)) : '';
    const parametrizacionBase = useMemo(() => {
        const base = getParametrosGobernanzaMenuParametrizacion(slug);
        if (!base)
            return null;
        if (!parametrizacionOverride)
            return base;
        return { ...base, ...parametrizacionOverride, slug: parametrizacionOverride.slug ?? base.slug };
    }, [slug, parametrizacionOverride]);
    const menuPathNorm = String(menuPath || '').trim();
    const menuPathOperativo = operacionesHub
        ? resolverMenuPathHubOperaciones(menuPathNorm)
        : menuPathNorm;
    const tipoSectionNorm = String(tipoSection || '').trim().toLowerCase();
    const sectionKeyOperativo = operacionesHub && tipoSectionNorm === GOBERNANZA_TIPO_SECTION_TENANT_GLOBAL
        ? GOBERNANZA_SECTION_GLOBAL
        : operacionesHub && tipoSectionNorm === GOBERNANZA_TIPO_SECTION_REGLAS_TG
            ? GOBERNANZA_TIPO_SECTION_REGLAS_TG
            : (parametrizacionBase?.section ?? slug);
    const menu = useGobernanzaModuloMenu({
        moduloSlug: slug || null,
        sectionKey: sectionKeyOperativo,
        menuPath: menuPathOperativo || null,
        syncDefaultAction: operacionesHub ? false : (syncDefaultAction ?? parametrizacionBase?.syncDefaultAction ?? true),
        /** Hub: pestañas en el padre sin navegar a subrutas (menú siempre visible). */
        inlineFormularios: operacionesHub || !menuPathNorm,
        operacionesHub,
        tipoSection,
        enabled: enabled && Boolean(slug || menuPathNorm || parametrizacionBase?.section),
        preferredActionId,
        allowedEndpointIds,
    });
    const config = useMemo(() => {
        if (!parametrizacionBase)
            return menu.config;
        return mergeParametrizacionConModuloApi(parametrizacionBase, menu.menuConfigApi);
    }, [parametrizacionBase, menu.config, menu.menuConfigApi]);
    const panelCopy = useMemo(() => {
        if (!parametrizacionBase) {
            return {
                panelTitle: menu.config.label || '',
                panelHint: menu.config.description || '',
                submenuTitle: menu.config.submenuTitle || 'Operaciones',
                submenuHint: menu.config.submenuHint || '',
            };
        }
        return resolvePanelCopy(parametrizacionBase, config);
    }, [parametrizacionBase, config, menu.config]);
    return {
        ...menu,
        parametrizacion: parametrizacionBase,
        config,
        panelTitle: panelCopy.panelTitle,
        panelHint: panelCopy.panelHint,
        submenuTitle: panelCopy.submenuTitle,
        submenuHint: panelCopy.submenuHint,
    };
}
export type ParametrosGobernanzaModuloMenuState = ReturnType<typeof useParametrosGobernanzaModuloMenu>;
