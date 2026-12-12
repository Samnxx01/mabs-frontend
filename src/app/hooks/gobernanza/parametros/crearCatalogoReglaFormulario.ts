import { gobernanzaEntityId } from "@/app/services/gobernanza/support/gobernanzaEntityId";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { fetchReglasTenantCached } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { isTenantSuperAdminScopeOption, pickArray, toMongoIdQueryParam, type CatalogSelection } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { fetchPoliticasRuntimeCatalogo } from "@/app/services/politicasRuntimeService";
import type { crearSelectoresPermisosGobernanza } from '@/app/services/gobernanza/selectoresPermisosGobernanzaService';
import type { useEstadoReglasGobernanza } from './useEstadoReglasGobernanza';
import type { crearSelectoresReglasGobernanza } from '@/app/services/gobernanza/selectoresReglasGobernanzaService';

type Opciones = Pick<ReturnType<typeof crearSelectoresPermisosGobernanza>, 'recortarSeleccionAlTechoRegla'>
  & Pick<ReturnType<typeof useEstadoReglasGobernanza>, 'ruleCatalog' | 'setPoliticasRuntimeCatalog' | 'setReglasPoliticasRuntimeSel'>
  & Pick<ReturnType<typeof crearSelectoresReglasGobernanza>, 'getFieldValue' | 'parsePoliticasRuntimeIdsFromRule'>
  & {
  setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
};

/** Vuelca en el catálogo lo que trae una regla o herencia y consulta las reglas del alcance. */
export function crearCatalogoReglaFormulario(opciones: Opciones) {
    const {
        setCatalogSelectionFor, recortarSeleccionAlTechoRegla, ruleCatalog, getFieldValue,
        parsePoliticasRuntimeIdsFromRule, setPoliticasRuntimeCatalog, setReglasPoliticasRuntimeSel,
    } = opciones;
    const pintarCatalogoDesdeHerenciaRow = (endpointId: string, h: any) => {
        const vistasIds = (Array.isArray(h?.vistas) ? h.vistas : [])
            .map((v: any) => String(v?._id || v?.iud || v || '').trim())
            .filter(Boolean);
        const accionesIds = (Array.isArray(h?.acciones) ? h.acciones : [])
            .map((a: any) => String(a?._id || a?.iud || a || '').trim())
            .filter(Boolean);
        setCatalogSelectionFor(endpointId, recortarSeleccionAlTechoRegla(endpointId, vistasIds, accionesIds));
    };
    const pintarCatalogoDesdeReglaId = (endpointId: string, reglaId: string) => {
        const rule = ruleCatalog[reglaId];
        if (!rule) {
            setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
            return;
        }
        const vistasIds = (Array.isArray(rule?.recurso) ? rule.recurso : [])
            .map((v: any) => String(v?._id || v?.iud || v || '').trim())
            .filter(Boolean);
        const accionesIds = (Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : [])
            .map((a: any) => String(a?._id || a?.iud || a || '').trim())
            .filter(Boolean);
        setCatalogSelectionFor(endpointId, { vistas: vistasIds, acciones: accionesIds });
    };
    const loadRuleCatalogParaAlcance = async (endpointId: string): Promise<Record<string, any>> => {
        // El valor del campo puede venir como objeto (opcion completa): se resuelve a su id, nunca a "[object Object]".
        const tgSel = gobernanzaEntityId(getFieldValue(endpointId, 'tenantGlobal'));
        const reglasParams: {
            tenantSuperTenant?: string;
            tenantGlobal?: string;
        } = {};
        if (isTenantSuperAdminScopeOption(tgSel)) {
            const saPicked = tgSel.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
            if (saPicked)
                reglasParams.tenantSuperTenant = toMongoIdQueryParam(saPicked);
        }
        else if (tgSel) {
            reglasParams.tenantGlobal = toMongoIdQueryParam(tgSel);
        }
        const res: any = await fetchReglasTenantCached(reglasParams);
        const rows = pickArray(res, ['data', 'reglas', 'items']);
        const rulesMap: Record<string, any> = {};
        rows.forEach((r: any) => {
            const rid = resolveReglaPublicId(r);
            const ridRaw = resolveReglaLegacyId(r);
            if (rid)
                rulesMap[rid] = r;
            if (ridRaw && ridRaw !== rid)
                rulesMap[ridRaw] = r;
        });
        return rulesMap;
    };
    const cargarPoliticasRuntimeParaReglaActualizar = (endpointId: string, rule: any) => {
        const idsFromRule = parsePoliticasRuntimeIdsFromRule(rule);
        void fetchPoliticasRuntimeCatalogo({})
            .then((rows) => {
            setPoliticasRuntimeCatalog(rows);
            if (idsFromRule.length) {
                setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpointId]: idsFromRule }));
            }
        })
            .catch(() => setPoliticasRuntimeCatalog([]));
    };
    return {
        pintarCatalogoDesdeHerenciaRow, pintarCatalogoDesdeReglaId, loadRuleCatalogParaAlcance,
        cargarPoliticasRuntimeParaReglaActualizar,
    };
}
