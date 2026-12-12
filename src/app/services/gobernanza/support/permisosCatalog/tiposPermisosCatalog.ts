import type { Accion, HeredaGlobalOption, Vista } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/** Estado y consultas del hook de gobernanza de los que depende el catálogo asignable. */
export interface PermisosCatalogDeps {
    vistas: Vista[];
    rutasJerarquia: any[];
    diosRecursosJerarquiaFlat: any[];
    acciones: Accion[];
    ruleCatalog: Record<string, any>;
    deltaByEndpoint: Record<string, any>;
    loadingDeltaByEndpoint: Record<string, boolean>;
    herenciaAsociadaDataByEndpoint: Record<string, any>;
    herenciasUsuario: any[];
    tenantGlobales: any[];
    tenantGlobalActor: any;
    getFieldValue: (endpointId: string, field: string) => string;
    actorEsTenantGlobalScope: () => boolean;
    actorEsTenantSuperAdmin: () => boolean;
    permiteReglaDiosEnActualizarReglasGlobales: (saId?: string) => boolean;
    getHeredaOptionsPermitidasPorTenantGlobal: (...args: any[]) => HeredaGlobalOption[];
    getHerenciaGlobalOpcionesParaTG: () => HeredaGlobalOption[];
    resolveReglaTechoPermUsuario: (endpointId: string) => Record<string, unknown> | null;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    consultaReglasGlobalesRamaCorporativo: (endpointId: string) => boolean;
    findReglaTechoJerarquiaSa: (saId: string) => any | undefined;
    resolveSaParaReglasGlobalesEndpoint: (endpointId: string) => string;
    resolveTenantGlobalIdFromRule: (rule: any) => string;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    saJerarquiaConCorporativo: boolean;
    scopeJwtSaAlcanceJerarquiaValidado: boolean;
}

/** Vistas y acciones que un endpoint de gobernanza permite seleccionar. */
export interface CatalogoPermisos {
    vistasCatalogo: Vista[];
    accionesCatalogo: Accion[];
}
