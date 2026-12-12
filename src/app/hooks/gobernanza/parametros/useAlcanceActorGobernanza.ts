import { crearContextoDiferido } from "@/app/utils/contextoDiferido";
import { useGobernanzaVistasPadreEffect } from "@/app/hooks/gobernanza/useGobernanzaCargaEffects";
import { resolverSaJerarquiaPosicion, resolverSaJerarquiaTieneCorporativoEnCounters, type SaPosicionJerarquia } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { diosReglaExecuteButtonClassName } from "@/app/services/gobernanza/support/diosReglaButtonStyles";
import { type GobernanzaCapabilityContext } from "@/app/services/gobernanza/support/gobernanzaEndpointCapabilities";
import type { ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useMemo, useState } from "react";
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';
import type { useEstadoHerenciasGobernanza } from './useEstadoHerenciasGobernanza';
import type { useVistaGobernanzaDerivada } from './useVistaGobernanzaDerivada';

type Opciones = Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'tenantGlobalActor' | 'tenantGlobalSelects' | 'tenantSuperAdminsJerarquiaCounters' | 'jerarquiaSaCounters'>
  & Pick<ReturnType<typeof useEstadoHerenciasGobernanza>, 'saFilterByEndpoint' | 'setDiffPadreData'>
  & Pick<ReturnType<typeof useVistaGobernanzaDerivada>, 'parametrizacionUiSets'>
  & {
  mode: NonNullable<ParametrosGobernanzaProps['mode']>;
};

/** Alcance del actor (SuperAdmin, Global, jerarquía) y lo que habilita en pantalla. */
export function useAlcanceActorGobernanza(opciones: Opciones) {
    const {
        tenantGlobalActor, tenantGlobalSelects, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters,
        saFilterByEndpoint, setDiffPadreData, mode, parametrizacionUiSets,
    } = opciones;
    const actorTieneScopeTenantSuperAdmin = Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
    const actorTieneGlobal = Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim());
    const actorTieneScopeTenantGlobal = actorTieneGlobal && !actorTieneScopeTenantSuperAdmin;
    const tenantGlobalSelectsLoaded = useMemo(() => Object.keys(tenantGlobalSelects || {}).length > 0, [tenantGlobalSelects]);
    const tenantUpdateTargets = useMemo(() => {
        const actorTenantSuperAdminId = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
        if (!actorTenantSuperAdminId)
            return [];
        return tenantSuperAdminsJerarquiaCounters
            .filter((tenant) => {
            const id = String(tenant?.id || '').trim();
            return Boolean(id && id !== actorTenantSuperAdminId);
        })
            .map((tenant) => ({
            id: String(tenant.id),
            label: String(tenant.label || '').trim() ||
                `${tenant.codigoJerarquia || 'SA'}${tenant.rolNombre ? ` · ${tenant.rolNombre}` : ''}${tenant.coporativoNombre ? ` · ${tenant.coporativoNombre}` : ''}`,
            meta: { scope: 'tenantSuperAdmin' as const },
        }));
    }, [tenantGlobalActor, tenantSuperAdminsJerarquiaCounters]);
    const esJwtSoloTenantSuperAdmin = useMemo(() => {
        const tsa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
        const tg = String(tenantGlobalActor?.tenantGlobalId || '').trim();
        const tc = String(tenantGlobalActor?.tenantCorporativoId || '').trim();
        return Boolean(tsa && !tg && !tc);
    }, [tenantGlobalActor]);
    const saJerarquiaTieneCorporativoEnCountersEfectivo = useMemo((): boolean | undefined => resolverSaJerarquiaTieneCorporativoEnCounters(String(tenantGlobalActor?.tenantSuperAdminId || '').trim(), jerarquiaSaCounters, tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters), [
        tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters,
        jerarquiaSaCounters,
    ]);
    const saJerarquiaConCorporativo = saJerarquiaTieneCorporativoEnCountersEfectivo === true;
    const saJerarquiaPosicion = useMemo((): SaPosicionJerarquia => resolverSaJerarquiaPosicion(String(tenantGlobalActor?.tenantSuperAdminId || '').trim(), jerarquiaSaCounters), [tenantGlobalActor?.tenantSuperAdminId, jerarquiaSaCounters]);
    const saIdSeleccionadoActualizar = String(saFilterByEndpoint['tenant-actualizar-global-reglas'] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
    const saJerarquiaPosicionDropdown = useMemo((): SaPosicionJerarquia => resolverSaJerarquiaPosicion(saIdSeleccionadoActualizar, jerarquiaSaCounters), [saIdSeleccionadoActualizar, jerarquiaSaCounters]);
    const [padreTotalVistas, setPadreTotalVistas] = useState<number | null>(null);
    useGobernanzaVistasPadreEffect(crearContextoDiferido({ saJerarquiaPosicionDropdown: () => saJerarquiaPosicionDropdown, saIdSeleccionadoActualizar: () => saIdSeleccionadoActualizar, setPadreTotalVistas: () => setPadreTotalVistas, setDiffPadreData: () => setDiffPadreData }), [saJerarquiaPosicionDropdown.esHijo, saIdSeleccionadoActualizar]);
    const saPuedeSincronizarJerarquia = saJerarquiaPosicion.esRaizPrimera || saJerarquiaPosicion.esHijo;
    const scopeJwtSaAlcanceJerarquiaValidado = useMemo(() => esJwtSoloTenantSuperAdmin &&
        saJerarquiaTieneCorporativoEnCountersEfectivo !== undefined, [esJwtSoloTenantSuperAdmin, saJerarquiaTieneCorporativoEnCountersEfectivo]);
    const diosReglaDiosExecuteDisabledReason = (() => {
        if (!esJwtSoloTenantSuperAdmin)
            return undefined;
        if (saJerarquiaTieneCorporativoEnCountersEfectivo === undefined) {
            return 'Validando alcance JWT en tenantJerarquiaCounter… Recarga datos si el botón no se habilita.';
        }
        return undefined;
    })();
    const diosReglaDiosExecuteButtonClassName = diosReglaExecuteButtonClassName(scopeJwtSaAlcanceJerarquiaValidado, esJwtSoloTenantSuperAdmin);
    const gobernanzaCapabilityContext = useMemo<GobernanzaCapabilityContext>(() => ({
        mode,
        tenantSuperAdminId: tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalId: tenantGlobalActor?.tenantGlobalId,
        tenantCorporativoId: tenantGlobalActor?.tenantCorporativoId,
        saJerarquiaConCorporativo,
        saJerarquiaTieneCorporativoEnCounters: saJerarquiaTieneCorporativoEnCountersEfectivo,
        parametrizacionUi: parametrizacionUiSets,
    }), [mode, tenantGlobalActor, saJerarquiaConCorporativo, saJerarquiaTieneCorporativoEnCountersEfectivo, parametrizacionUiSets]);
    return {
        actorTieneScopeTenantSuperAdmin, actorTieneGlobal, actorTieneScopeTenantGlobal,
        tenantGlobalSelectsLoaded, tenantUpdateTargets, esJwtSoloTenantSuperAdmin,
        saJerarquiaTieneCorporativoEnCountersEfectivo, saJerarquiaConCorporativo, saJerarquiaPosicion,
        saJerarquiaPosicionDropdown, padreTotalVistas, saPuedeSincronizarJerarquia,
        scopeJwtSaAlcanceJerarquiaValidado, diosReglaDiosExecuteDisabledReason,
        diosReglaDiosExecuteButtonClassName, gobernanzaCapabilityContext,
    };
}
