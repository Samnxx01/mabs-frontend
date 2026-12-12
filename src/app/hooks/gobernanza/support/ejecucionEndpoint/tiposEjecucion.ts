/** Contratos compartidos por los pasos que ejecutan un endpoint de Gobernanza. */
import type React from 'react';
import type { CatalogSelection, GenericSelectOption, PermisoItem } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/** Estado, selectores y acciones del hook que necesita la ejecución de un endpoint. */
export interface RunEndpointDeps {
    diosReglaAccionesSeleccion: Record<string, string[]>;
    diosReglaRecursosSeleccion: Record<string, string[]>;
    dominioPorSaMap: any;
    reglas: any[];
    ruleCatalog: Record<string, any>;
    running: Record<string, boolean>;
    suiteSelByEndpoint: Record<string, string>;
    tenantGlobalActor: any;
    tenantGlobalSelects: Record<string, GenericSelectOption[]>;
    tenantSuperAdminsJerarquiaCounters: any[];
    usuariosDestinoSel: Record<string, string[]>;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    herenciaAsociadaOptionsByEndpoint: Record<string, any[]>;
    rutasJerarquia: any[];
    saJerarquiaConCorporativo: boolean;
    vistasDesactivarSeleccion: Record<string, string[]>;
    setResult: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    setResultData: React.Dispatch<React.SetStateAction<Record<string, any>>>;
    setRunning: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setFieldValue: (endpointId: string, field: string, value: string) => void;
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setVistasDesactivarSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    actorEsTenantGlobalScope: () => boolean;
    actorEsTenantSuperAdmin: () => boolean;
    actualizarReglasGlobalesSoloLectura: (...args: any[]) => any;
    appendPoliticasRuntimeIdsToBody: (endpointId: string, body: Record<string, unknown>) => void;
    aplicarSecurityPlatformDesdeSaDiosRegla: (endpointId: string, selectedSa: string) => void;
    buildDiosReglaSaMetasMap: (...args: any[]) => any;
    findReglaTechoJerarquiaSa: (saId: string) => any | undefined;
    getBulkAllMode: (endpointId: string) => boolean;
    getCatalogSelection: (endpointId: string) => CatalogSelection;
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getDiosReglaUsuariosPorTenantSel: (endpointId: string) => Record<string, string[]>;
    getFieldValue: (endpointId: string, field: string) => string;
    getPermisos: (endpointId: string) => PermisoItem[];
    getPermisosCatalog: (endpointId: string, ruleIdOverride?: string, deltaOverride?: any) => {
        vistasCatalogo: Array<{ id: string }>;
        accionesCatalogo: Array<{ id: string }>;
    };
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<any>;
    }) => Promise<void>;
    recortarSeleccionAlTechoRegla: (endpointId: string, vistas: string[], acciones: string[]) => {
        vistas: string[];
        acciones: string[];
    };
    reglaSinTenantGlobalMaterializado: (rule: any) => boolean;
    resolveReglaTechoPermUsuario: (endpointId: string) => any;
    resolveSaParaReglasGlobalesEndpoint: (endpointId: string) => string;
    resolveDominioTenatPorSa: (...args: any[]) => any;
    resolveTenantGlobalIdFromRule: (rule: any) => string;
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
