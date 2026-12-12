import type { CatalogoReglas, HerenciaGobernanza, ReglaGobernanza } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { comoLista, leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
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
    const pintarCatalogoDesdeHerenciaRow = (endpointId: string, h: HerenciaGobernanza) => {
        const vistasIds = comoLista(h?.vistas)
            .map((v) => String(leerProp(v, '_id') || leerProp(v, 'iud') || v || '').trim())
            .filter(Boolean);
        const accionesIds = comoLista(h?.acciones)
            .map((a) => String(leerProp(a, '_id') || leerProp(a, 'iud') || a || '').trim())
            .filter(Boolean);
        setCatalogSelectionFor(endpointId, recortarSeleccionAlTechoRegla(endpointId, vistasIds, accionesIds));
    };
    const pintarCatalogoDesdeReglaId = (endpointId: string, reglaId: string) => {
        const rule = ruleCatalog[reglaId];
        if (!rule) {
            setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
            return;
        }
        const vistasIds = comoLista(rule?.recurso)
            .map((v) => String(leerProp(v, '_id') || leerProp(v, 'iud') || v || '').trim())
            .filter(Boolean);
        const accionesIds = comoLista(rule?.accionesUsu)
            .map((a) => String(leerProp(a, '_id') || leerProp(a, 'iud') || a || '').trim())
            .filter(Boolean);
        setCatalogSelectionFor(endpointId, { vistas: vistasIds, acciones: accionesIds });
    };
    const loadRuleCatalogParaAlcance = async (endpointId: string): Promise<CatalogoReglas> => {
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
        const res: unknown = await fetchReglasTenantCached(reglasParams);
        const rows = pickArray(res, ['data', 'reglas', 'items']);
        const rulesMap: CatalogoReglas = {};
        rows.forEach((r) => {
            const rid = resolveReglaPublicId(r);
            const ridRaw = resolveReglaLegacyId(r);
            if (rid)
                rulesMap[rid] = r;
            if (ridRaw && ridRaw !== rid)
                rulesMap[ridRaw] = r;
        });
        return rulesMap;
    };
    const cargarPoliticasRuntimeParaReglaActualizar = (endpointId: string, rule: ReglaGobernanza) => {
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
