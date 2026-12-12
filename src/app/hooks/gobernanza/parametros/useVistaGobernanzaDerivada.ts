import { useGobernanzaParametrizacionUi } from "@/app/hooks/gobernanza/support/useGobernanzaParametrizacionUi";
import { esRutaHubGobernanzaPermisos, esRutaHubGobernanzaReglas, esRutaHubGobernanzaTenant, esRutaHubGobernanzaTenantGlobal, GOBERNANZA_TIPO_SECTION_PERMISOS_SA, GOBERNANZA_TIPO_SECTION_REGLAS_SA, GOBERNANZA_TIPO_SECTION_TENANT_GLOBAL, GOBERNANZA_TIPO_SECTION_TENANT_SUPER_ADMIN } from "@/app/services/gobernanza/support/gobernanzaActionIds";
import type { ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useMemo } from "react";
import { useLocation } from "react-router-dom";

type Opciones = {
  menuPathProp: ParametrosGobernanzaProps['menuPath'];
  operacionesHub: NonNullable<ParametrosGobernanzaProps['operacionesHub']>;
  tipoSectionProp: ParametrosGobernanzaProps['tipoSection'];
  lockedSection: ParametrosGobernanzaProps['lockedSection'];
  preferredActionIdProp: ParametrosGobernanzaProps['preferredActionId'];
  mode: NonNullable<ParametrosGobernanzaProps['mode']>;
  allowedEndpointIds: ParametrosGobernanzaProps['allowedEndpointIds'];
  inlineModuloSlug: ParametrosGobernanzaProps['inlineModuloSlug'];
  shellVariant: NonNullable<ParametrosGobernanzaProps['shellVariant']>;
  initialSection: NonNullable<ParametrosGobernanzaProps['initialSection']>;
};

/** Valores derivados de las propiedades de la pantalla: ruta de menú, tipo de sección, modo y conjuntos de endpoints. */
export function useVistaGobernanzaDerivada(opciones: Opciones) {
    const {
        menuPathProp, operacionesHub, tipoSectionProp, lockedSection, preferredActionIdProp, mode,
        allowedEndpointIds, inlineModuloSlug, shellVariant, initialSection,
    } = opciones;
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
    return {
        parametrizacionUiSets, HIDDEN_ENDPOINT_IDS, RULES_ENDPOINT_IDS, SUPERADMIN_RULES_ENDPOINT_IDS,
        DIOS_REGLAS_ENDPOINT_IDS, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS,
        ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA,
        resolvedMenuPath, effectiveOperacionesHub, effectiveTipoSection, preferredActionId, isRulesMode,
        compactShell, initialResolvedSection,
    };
}
