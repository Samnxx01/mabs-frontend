import { type GenericSelectOption, type SaJerarquiaMeta, type TenantCorporativoOption, type TenantGlobal } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { type SaJerarquiaCounterIndice } from "@/app/services/gobernanza/support/saJerarquiaCounterFilter";
import { useRef, useState } from "react";

/** Tenants, jerarquía SuperAdmin, actor autenticado y opciones de los selects. */
export function useEstadoTenantsGobernanza() {
    const [tenantGlobales, setTenantGlobales] = useState<TenantGlobal[]>([]);
    const [tenantSuperAdminsJerarquiaCounters, setTenantSuperAdminsJerarquiaCounters] = useState<SaJerarquiaMeta[]>([]);
    const [jerarquiaSaCounters, setJerarquiaSaCounters] = useState<SaJerarquiaCounterIndice[]>([]);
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
    return {
        tenantGlobales, setTenantGlobales, tenantSuperAdminsJerarquiaCounters,
        setTenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters, setJerarquiaSaCounters,
        tenantCorporativos, setTenantCorporativos, tenantGlobalSelects, setTenantGlobalSelects,
        tenantActualizarPrefillLoading, setTenantActualizarPrefillLoading, tenantActualizarLoadedIdRef,
        tenantActualizarLabelsRef, tenantGlobalActor, setTenantGlobalActor, setTenantGlobalSelectsDebug,
        tenantCorpLoadingByEndpoint, setTenantCorpLoadingByEndpoint, tenantCorpErrorByEndpoint,
        setTenantCorpErrorByEndpoint,
    };
}
