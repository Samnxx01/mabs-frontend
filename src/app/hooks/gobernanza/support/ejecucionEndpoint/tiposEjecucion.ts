/** Contratos compartidos por los pasos que ejecutan un endpoint de Gobernanza. */
import type React from 'react';
import type { ActorTenantGlobal, CatalogoReglas, DeltaReglaGobernanza, ReglaGobernanza } from '@/app/services/gobernanza/support/gobernanzaTiposCompartidos';
import type { DiosReglaSaMeta } from '@/app/services/gobernanza/support/diosReglaAlcanceHelpers';
import type { HydrateBundle } from '@/app/services/gobernanza/support/parametrosGobernanzaHydrate';
import type { CatalogSelection, GenericSelectOption, NodoRuta, PermisoItem, ReglaOption, SaJerarquiaMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { DominioPorSaMap } from '@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog';

/** Estado, selectores y acciones del hook que necesita la ejecución de un endpoint. */
export interface RunEndpointDeps {
    diosReglaAccionesSeleccion: Record<string, string[]>;
    diosReglaRecursosSeleccion: Record<string, string[]>;
    dominioPorSaMap: DominioPorSaMap;
    reglas: ReglaOption[];
    ruleCatalog: CatalogoReglas;
    running: Record<string, boolean>;
    suiteSelByEndpoint: Record<string, string>;
    tenantGlobalActor: ActorTenantGlobal;
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    tenantSuperAdminsJerarquiaCounters: SaJerarquiaMeta[];
    usuariosDestinoSel: Record<string, string[]>;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    herenciaAsociadaOptionsByEndpoint: Record<string, GenericSelectOption[]>;
    rutasJerarquia: NodoRuta[];
    saJerarquiaConCorporativo: boolean;
    vistasDesactivarSeleccion: Record<string, string[]>;
    setResult: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    setResultData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
    setRunning: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setFieldValue: (endpointId: string, field: string, value: string) => void;
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setVistasDesactivarSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    actorEsTenantGlobalScope: () => boolean;
    actorEsTenantSuperAdmin: () => boolean;
    actualizarReglasGlobalesSoloLectura: () => boolean;
    appendPoliticasRuntimeIdsToBody: (endpointId: string, body: Record<string, unknown>) => void;
    aplicarSecurityPlatformDesdeSaDiosRegla: (endpointId: string, selectedSa: string) => void;
    buildDiosReglaSaMetasMap: () => Map<string, DiosReglaSaMeta>;
    findReglaTechoJerarquiaSa: (saId: string) => unknown;
    getBulkAllMode: (endpointId: string) => boolean;
    getCatalogSelection: (endpointId: string) => CatalogSelection;
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getDiosReglaUsuariosPorTenantSel: (endpointId: string) => Record<string, string[]>;
    getFieldValue: (endpointId: string, field: string) => string;
    getPermisos: (endpointId: string) => PermisoItem[];
    getPermisosCatalog: (endpointId: string, ruleIdOverride?: string, deltaOverride?: DeltaReglaGobernanza) => {
        vistasCatalogo: Array<{ id: string }>;
        accionesCatalogo: Array<{ id: string }>;
    };
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>;
    recortarSeleccionAlTechoRegla: (endpointId: string, vistas: string[], acciones: string[]) => {
        vistas: string[];
        acciones: string[];
    };
    reglaSinTenantGlobalMaterializado: (rule: unknown) => boolean;
    resolveReglaTechoPermUsuario: (endpointId: string) => ReglaGobernanza | null;
    resolveSaParaReglasGlobalesEndpoint: (endpointId: string) => string;
    resolveDominioTenatPorSa: (dominioPorSa: DominioPorSaMap, tenantSuperAdminId: string) => string;
    resolveTenantGlobalIdFromRule: (rule: unknown) => string;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    validarAlcanceDiosRegla: (endpointId: string) => void;
}

/** Solicitud en construcción: cada paso la completa o la sustituye antes de enviarla. */
export interface SolicitudEndpoint {
    body: Record<string, unknown>;
    headers: Record<string, string>;
    resolvedPath: string;
}

/** Opciones HTTP de la solicitud; `body` es el mismo objeto de {@link SolicitudEndpoint}. */
export type PayloadEndpoint = {
    method: string;
    headers: Record<string, string>;
    body?: unknown;
};
