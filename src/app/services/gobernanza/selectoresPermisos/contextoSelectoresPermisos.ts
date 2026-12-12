import type React from 'react';
import type { DiosReglaSaMeta } from '@/app/services/gobernanza/support/diosReglaAlcanceHelpers';
import type { SaPosicionJerarquia } from '@/app/services/gobernanza/support/diosReglaAyudaHelpers';
import type {
    Accion,
    CatalogSelection,
    GenericSelectOption,
    HeredaGlobalOption,
    HeredaScope,
    NodoRuta,
    PermisoItem,
    SaJerarquiaMeta,
    TenantCorporativoOption,
    TenantGlobal,
    Vista,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { SaJerarquiaCounterIndice } from '@/app/services/gobernanza/support/saJerarquiaCounterFilter';
import type { JerarquiaResponse } from '@/app/services/tenantUsuariosService';
import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';

/**
 * Estado y utilidades que los selectores de permisos leen en el momento de ejecutarse (nunca al construirse).
 * Cada sub-fábrica declara solo las claves que usa.
 */
export interface ContextoSelectoresPermisos {
    buildDiosReglaSaMetasMap: () => Map<string, DiosReglaSaMeta>;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getDiosReglaUsuariosPorTenantSel: (endpointId: string) => Record<string, string[]>;
    getFieldValue: (endpointId: string, key: string) => string;
    ruleCatalog: Record<string, unknown>;
    buildCatalogSelectionFromReglaGlobal: (rule: unknown) => CatalogSelection;
    endpointEsReglasGlobalesTenant: (endpointId: string) => boolean;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    vistas: Vista[];
    rutasJerarquia: NodoRuta[];
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    getCatalogSelection: (endpointId: string) => CatalogSelection;
    tenantGlobales: TenantGlobal[];
    herenciasUsuario: unknown[];
    herenciasExistentesPorTG: Record<string, unknown[]>;
    heredaGlobalOptions: HeredaGlobalOption[];
    heredaGlobalScopeById: Record<string, HeredaScope>;
    usuariosDestinoSel: Record<string, string[]>;
    tenantCorporativos: TenantCorporativoOption[];
    resolveSaIdsEquivalentes: (saId: string) => Set<string>;
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    preferredActionId: string | null;
    initialEndpointId: string | null;
    tenantSuperAdminsJerarquiaCounters: SaJerarquiaMeta[];
    saFilterByEndpoint: Record<string, string>;
    jerarquiaSaCounters: SaJerarquiaCounterIndice[];
    jerarquiaUsuariosRef: React.RefObject<JerarquiaResponse | null>;
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN: Set<string>;
    ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA: Set<string>;
    tenantGlobalesOpcionesDesdeReglasPorSa: (saId: string, catalogOverride?: Record<string, unknown>) => TenantGlobal[];
    saJerarquiaConCorporativo: boolean;
    getPermisosCatalogBase: (endpointId: string, ruleIdOverride?: string, deltaOverride?: unknown) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    };
    saJerarquiaPosicion: SaPosicionJerarquia;
    permisoData: Record<string, PermisoItem[]>;
}
