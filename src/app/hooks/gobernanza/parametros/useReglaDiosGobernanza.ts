import { valorDominiosDeRegla } from '@/app/services/gobernanza/formulario/dominiosRegla';
import { resolverSecurityPlatformDesdeTenantSa } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { gobernanzaEntityId } from "@/app/services/gobernanza/support/gobernanzaEntityId";
import { findReglaPlataformaPorSuperAdmin } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { findReglaTenantNoPlataformaPorSuperAdmin, resolveDominioTenatPorSa } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { resolverCadenaAscSa } from "@/app/services/gobernanza/support/saJerarquiaCounterFilter";
import { fetchPoliticasRuntimeCatalogo } from "@/app/services/politicasRuntimeService";
import { useCallback } from "react";
import type { useEstadoReglasGobernanza } from './useEstadoReglasGobernanza';
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';
import type { crearSelectoresReglasGobernanza } from '@/app/services/gobernanza/selectoresReglasGobernanzaService';

type Opciones = Pick<ReturnType<typeof useEstadoReglasGobernanza>, 'ruleCatalog' | 'setDiosReglaRecursosSeleccion' | 'setDiosReglaAccionesSeleccion' | 'dominioPorSaMap' | 'setReglasPoliticasRuntimeSel' | 'setPoliticasRuntimeCatalog'>
  & Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'jerarquiaSaCounters' | 'tenantSuperAdminsJerarquiaCounters' | 'tenantGlobalSelects'>
  & Pick<ReturnType<typeof crearSelectoresReglasGobernanza>, 'parsePoliticasRuntimeIdsFromRule'>
  & {
  setFieldValue: (endpointId: string, key: string, value: string) => void;
};

/** Regla DIOS aplicable a un SuperAdmin (propia o del padre) y su volcado al formulario. */
export function useReglaDiosGobernanza(opciones: Opciones) {
    const {
        ruleCatalog, jerarquiaSaCounters, setDiosReglaRecursosSeleccion, setDiosReglaAccionesSeleccion,
        setFieldValue, dominioPorSaMap, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects,
        parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel, setPoliticasRuntimeCatalog,
    } = opciones;
    const resolverReglaDiosParaSa = useCallback((saId: string): {
        regla: Record<string, unknown> | undefined;
        origen: 'propia' | 'padre' | 'ninguna';
    } => {
        const saKey = String(saId || '').trim();
        if (!saKey)
            return { regla: undefined, origen: 'ninguna' };
        const propia = findReglaPlataformaPorSuperAdmin(ruleCatalog, saKey);
        if (propia)
            return { regla: propia, origen: 'propia' };
        // Cadena raíz → SA elegido (ordenada por secuencia): se recorre del padre más cercano hacia la raíz.
        // El hijo toma la regla de un padre que sea tenant, nunca la del DIOS (la raíz sin codigoPadre ni ninguna
        // regla de plataforma): lo ya establecido por el DIOS no se hereda.
        const ascendentes = resolverCadenaAscSa(jerarquiaSaCounters, saKey)
            .filter((fila) => String(fila.tenantSuperAdminId || '').trim() !== saKey)
            .filter((fila) => Boolean(String(fila.codigoPadre || '').trim()))
            .reverse();
        for (const padre of ascendentes) {
            const reglaPadre = findReglaTenantNoPlataformaPorSuperAdmin(ruleCatalog, String(padre.tenantSuperAdminId || '').trim());
            if (reglaPadre)
                return { regla: reglaPadre, origen: 'padre' };
        }
        return { regla: undefined, origen: 'ninguna' };
    }, [ruleCatalog, jerarquiaSaCounters]);
    const aplicarReglaDiosParametrizadaAlFormulario = useCallback((endpointId: string, saId: string) => {
        const saKey = String(saId || '').trim();
        if (!saKey)
            return;
        const { regla, origen } = resolverReglaDiosParaSa(saKey);
        // Los dominios de una regla heredada del padre no son de este tenant: solo se precargan los propios.
        setFieldValue(endpointId, 'apisDominiosIds', origen === 'propia' ? valorDominiosDeRegla(regla) : '');
        if (!regla)
            return;
        const recIds = (Array.isArray(regla?.recurso) ? regla.recurso : [])
            .map((v: Record<string, unknown>) => gobernanzaEntityId(v))
            .filter(Boolean);
        const accIds = (Array.isArray(regla?.accionesUsu) ? regla.accionesUsu : [])
            .map((a: Record<string, unknown>) => gobernanzaEntityId(a))
            .filter(Boolean);
        if (recIds.length) {
            setDiosReglaRecursosSeleccion((prev) => ({ ...prev, [endpointId]: recIds }));
        }
        if (accIds.length) {
            setDiosReglaAccionesSeleccion((prev) => ({ ...prev, [endpointId]: accIds }));
        }
        const ctxRow = Array.isArray(regla?.contextoDefi) ? regla.contextoDefi[0] : null;
        const ctxId = String(ctxRow?._id || ctxRow || '').trim();
        if (ctxId) {
            setFieldValue(endpointId, 'contexto', ctxId);
        }
        const dominio = resolveDominioTenatPorSa(dominioPorSaMap, saKey);
        if (dominio) {
            setFieldValue(endpointId, 'dominioTenatGlobales', dominio);
        }
        const sp = resolverSecurityPlatformDesdeTenantSa(saKey, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []);
        setFieldValue(endpointId, 'securityPlatform', sp ? 'true' : 'false');
        const politicasIds = parsePoliticasRuntimeIdsFromRule(regla);
        if (politicasIds.length) {
            setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpointId]: politicasIds }));
        }
        void fetchPoliticasRuntimeCatalogo({})
            .then((rows) => setPoliticasRuntimeCatalog(rows))
            .catch(() => setPoliticasRuntimeCatalog([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setFieldValue y parsePoliticasRuntimeIdsFromRule se recrean en cada render del orquestador (no son estables); añadirlos recrearía este callback siempre y lo usan efectos con listas de dependencias propias. Los setters de useState son estables.
    }, [dominioPorSaMap, resolverReglaDiosParaSa, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant]);
    const aplicarSecurityPlatformDesdeSaDiosRegla = useCallback((endpointId: string, saId: string) => {
        const saKey = String(saId || '').trim();
        if (!saKey)
            return;
        const sp = resolverSecurityPlatformDesdeTenantSa(saKey, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []);
        setFieldValue(endpointId, 'securityPlatform', sp ? 'true' : 'false');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setFieldValue se recrea en cada render del orquestador (no es estable); añadirlo recrearía este callback siempre
    }, [tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant]);
    return {
        resolverReglaDiosParaSa, aplicarReglaDiosParametrizadaAlFormulario,
        aplicarSecurityPlatformDesdeSaDiosRegla,
    };
}
