import { ENDPOINTS } from "@/app/services/gobernanza/support/parametrosGobernanzaEndpoints";
import type { EndpointSection, EndpointSpec, ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useCallback, useMemo, useRef } from "react";
import type { useVistaGobernanzaDerivada } from './useVistaGobernanzaDerivada';
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';
import type { useEstadoPantallaGobernanza } from './useEstadoPantallaGobernanza';

type Opciones = Pick<ReturnType<typeof useVistaGobernanzaDerivada>, 'isRulesMode' | 'RULES_ENDPOINT_IDS' | 'SUPERADMIN_RULES_ENDPOINT_IDS' | 'HIDDEN_ENDPOINT_IDS' | 'parametrizacionUiSets'>
  & Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'tenantGlobalActor'>
  & Pick<ReturnType<typeof useEstadoPantallaGobernanza>, 'activeSection' | 'endpointSearch' | 'searchParams' | 'setSearchParams'>
  & {
  mode: NonNullable<ParametrosGobernanzaProps['mode']>;
  allowedEndpointIds: ParametrosGobernanzaProps['allowedEndpointIds'];
  cardDesignQueryParam: NonNullable<ParametrosGobernanzaProps['cardDesignQueryParam']>;
};

/** Endpoints disponibles por modo y sección, navegación y ruta de diseño. */
export function useEndpointsGobernanza(opciones: Opciones) {
    const {
        mode, allowedEndpointIds, isRulesMode, RULES_ENDPOINT_IDS, SUPERADMIN_RULES_ENDPOINT_IDS,
        HIDDEN_ENDPOINT_IDS, tenantGlobalActor, activeSection, endpointSearch,
        searchParams, cardDesignQueryParam, setSearchParams,
    } = opciones;
    const tenantPrimaryForms = useMemo(() => {
        if (mode === 'superAdminRules') {
            return { rules: null, superAdmin: null, tenantGlobal: null };
        }
        if (mode === 'rules') {
            return {
                rules: ENDPOINTS.find((e) => e.id === 'tenant-crear-global-reglas') || null,
                superAdmin: null,
                tenantGlobal: null
            };
        }
        return {
            rules: null,
            superAdmin: ENDPOINTS.find((e) => e.id === 'tenant-crear-global-admin') || null,
            tenantGlobal: ENDPOINTS.find((e) => e.id === 'tenant-crear-global-usuario') || null
        };
    }, [mode]);
    const visibleTenantPrimaryForms = useMemo(() => {
        if (mode === 'superAdminRules')
            return [];
        if (allowedEndpointIds)
            return [];
        if (isRulesMode)
            return tenantPrimaryForms.rules ? [tenantPrimaryForms.rules] : [];
        // modo superAdmin: flujo tenantSuperAdmin -> tenantGlobal y listados SA (pantalla TenantSuperAdmin)
        if (mode === 'superAdmin') {
            return tenantPrimaryForms.superAdmin ? [tenantPrimaryForms.superAdmin] : [];
        }
        // modo full: flujo puro tenantGlobal (Descendencia) en ParametrosGobernanza
        const items = [];
        if (tenantPrimaryForms.tenantGlobal)
            items.push(tenantPrimaryForms.tenantGlobal);
        return items;
    }, [allowedEndpointIds, isRulesMode, mode, tenantPrimaryForms]);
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
    }, [mode, allowedSet, RULES_ENDPOINT_IDS, SUPERADMIN_RULES_ENDPOINT_IDS, HIDDEN_ENDPOINT_IDS]);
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
    }, [activeSection, endpointSearch, tenantGlobalActor, availableEndpoints, mode, allowedEndpointIds]);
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
    const clearDesignRoute = useCallback(() => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete(cardDesignQueryParam);
            return next;
        }, { replace: true });
    }, [cardDesignQueryParam, setSearchParams]);
    const lastOpenedRouteEndpointRef = useRef<string | undefined>(undefined);
    return {
        availableEndpoints, sectionCounts, endpointsBySection, endpointNavItems, designRouteEndpoint,
        clearDesignRoute, lastOpenedRouteEndpointRef,
    };
}
