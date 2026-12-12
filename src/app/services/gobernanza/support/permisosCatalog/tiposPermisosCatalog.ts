import type { DiosRecursoRow } from '@/app/services/gobernanza/support/diosReglaRecursosJerarquia';
import type { Accion, HeredaGlobalOption, NodoRuta, TenantGlobal, Vista } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/** Estado y consultas del hook de gobernanza de los que depende el catálogo asignable. */
export interface PermisosCatalogDeps {
    vistas: Vista[];
    rutasJerarquia: NodoRuta[];
    diosRecursosJerarquiaFlat: DiosRecursoRow[];
    acciones: Accion[];
    ruleCatalog: Record<string, unknown>;
    deltaByEndpoint: Record<string, unknown>;
    loadingDeltaByEndpoint: Record<string, boolean>;
    herenciaAsociadaDataByEndpoint: Record<string, Record<string, unknown>>;
    herenciasUsuario: unknown[];
    tenantGlobales: TenantGlobal[];
    tenantGlobalActor: {
        tenantSuperAdminId?: string | null;
        tenantGlobalId?: string | null;
        tenantCorporativoId?: string | null;
    };
    getFieldValue: (endpointId: string, field: string) => string;
    actorEsTenantGlobalScope: () => boolean;
    actorEsTenantSuperAdmin: () => boolean;
    permiteReglaDiosEnActualizarReglasGlobales: (saId?: string) => boolean;
    getHeredaOptionsPermitidasPorTenantGlobal: (tenantGlobalId: string) => HeredaGlobalOption[];
    getHerenciaGlobalOpcionesParaTG: () => HeredaGlobalOption[];
    resolveReglaTechoPermUsuario: (endpointId: string) => Record<string, unknown> | null;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    consultaReglasGlobalesRamaCorporativo: (endpointId: string) => boolean;
    findReglaTechoJerarquiaSa: (saId: string) => unknown;
    resolveSaParaReglasGlobalesEndpoint: (endpointId: string) => string;
    resolveTenantGlobalIdFromRule: (rule: unknown) => string;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    saJerarquiaConCorporativo: boolean;
    scopeJwtSaAlcanceJerarquiaValidado: boolean;
}

/** Vistas y acciones que un endpoint de gobernanza permite seleccionar. */
export interface CatalogoPermisos {
    vistasCatalogo: Vista[];
    accionesCatalogo: Accion[];
}
